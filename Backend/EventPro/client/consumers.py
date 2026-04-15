# client/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import AccessToken
from app.models import Conversation, Message, ConversationParticipant
from django.utils import timezone

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = self.scope['url_route']['kwargs']['room_id']
        self.room_group_name = f'chat_{self.room_id}'
        
        # Authentication
        token = self.scope['query_string'].decode().split('token=')[-1] if 'token=' in self.scope['query_string'].decode() else None
        
        if token:
            try:
                access_token = AccessToken(token)
                user_id = access_token['user_id']
                self.user = await self.get_user(user_id)
            except Exception:
                self.user = None
        else:
            self.user = None
        
        if not self.user:
            await self.close()
            return
        
        # Check if user is participant
        is_participant = await self.is_participant(self.user.id, self.room_id)
        if not is_participant:
            await self.close()
            return
        
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
    
    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
    
    async def receive(self, text_data):
        text_data_json = json.loads(text_data)
        message = text_data_json['message']
        
        # Save message to database
        saved_message = await self.save_message(message)
        
        # Send message to room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'chat_message',
                'message': message,
                'sender_id': self.user.id,
                'sender_name': f"{self.user.first_name} {self.user.last_name}",
                'timestamp': saved_message['timestamp']
            }
        )
    
    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message',
            'message': event['message'],
            'sender_id': event['sender_id'],
            'sender_name': event['sender_name'],
            'timestamp': event['timestamp']
        }))
    
    @database_sync_to_async
    def get_user(self, user_id):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        try:
            return User.objects.get(id=user_id)
        except User.DoesNotExist:
            return None
    
    @database_sync_to_async
    def is_participant(self, user_id, room_id):
        return ConversationParticipant.objects.filter(
            conversation_id=room_id,
            user_id=user_id,
            left_at__isnull=True
        ).exists()
    
    @database_sync_to_async
    def save_message(self, message):
        conversation = Conversation.objects.get(id=self.room_id)
        msg = Message.objects.create(
            conversation=conversation,
            sender=self.user,
            content=message
        )
        return {
            'id': msg.id,
            'timestamp': msg.sent_at.isoformat()
        }