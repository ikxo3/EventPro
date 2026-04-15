// ==================== CHAT FUNCTIONS - BACKEND INTEGRATED ====================

// Load chat rooms from API
async function loadChatRooms() {
    const container = document.getElementById('chatRoomsList');
    if (!container) return;
    
    try {
        const response = await apiRequest('conversations/', 'GET', null, true);
        chatRooms = response.results || response;
        
        if (!chatRooms || chatRooms.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-comments"></i>
                    <p>No active conversations</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = chatRooms.map(room => createChatRoomCard(room)).join('');
        
        // Update unread counts
        await updateChatUnreadCount();
        
    } catch (error) {
        console.error('Failed to load chat rooms:', error);
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <p>Failed to load conversations</p>
                <button class="btn btn-outline" onclick="loadChatRooms()">Retry</button>
            </div>
        `;
    }
}

// Create chat room card HTML - using OLD CSS classes
function createChatRoomCard(room) {
    const lastMessage = room.last_message?.content || 'No messages yet';
    const lastMessageTime = room.last_message?.sent_at || room.updated_at;
    const timeAgo = getTimeAgo(lastMessageTime);
    const unreadCount = room.unread_count || 0;
    
    // Get other participant name
    let otherParticipant = 'Chat';
    if (room.participants) {
        const currentUserId = JSON.parse(localStorage.getItem('user') || '{}').id;
        const other = room.participants.find(p => p.user !== currentUserId);
        if (other) {
            otherParticipant = other.user_name || 'User';
        }
    }
    
    const displayTitle = room.event_title || otherParticipant;
    
    return `
        <div class="chat-room-card" onclick="openChatRoom(${room.id})">
            <div class="chat-room-icon">
                <i class="fas fa-comments"></i>
            </div>
            <div class="chat-room-info">
                <h4>
                    ${displayTitle}
                    ${unreadCount > 0 ? `<span class="unread-badge">${unreadCount}</span>` : ''}
                </h4>
                <p>${room.participants?.length || 2} participants</p>
                <p style="font-size: 0.8rem; color: #999;">Last: ${escapeHtml(lastMessage.substring(0, 50))}</p>
            </div>
        </div>
    `;
}

// Get time ago string
function getTimeAgo(dateStr) {
    if (!dateStr) return 'Just now';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMins = Math.floor((now - date) / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)} hours ago`;
    return date.toLocaleDateString();
}

// Open chat room
async function openChatRoom(roomId) {
    try {
        const messages = await apiRequest(`conversations/${roomId}/messages/`, 'GET', null, true);
        const room = chatRooms.find(r => r.id === roomId);
        if (!room) return;
        
        currentChatRoom = {
            ...room,
            messages: messages || []
        };
        
        await apiRequest(`conversations/${roomId}/mark-read/`, 'POST', {}, true);
        
        if (room.unread_count) {
            room.unread_count = 0;
            await updateChatUnreadCount();
        }
        
        document.getElementById('chatRoomsList').style.display = 'none';
        document.getElementById('activeChat').style.display = 'block';
        
        let displayTitle = room.event_title || 'Chat';
        document.getElementById('currentChatTitle').textContent = displayTitle;
        
        loadChatMessages(currentChatRoom);
        initWebSocket(roomId);
        
    } catch (error) {
        console.error('Failed to open chat room:', error);
        showToast('Failed to load messages', 'error');
    }
}

// WebSocket connection
let chatSocket = null;

function initWebSocket(roomId) {
    if (chatSocket) chatSocket.close();
    
    const token = localStorage.getItem('access_token');
    const wsScheme = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    const wsUrl = `${wsScheme}${window.location.host}/ws/chat/${roomId}/?token=${token}`;
    
    chatSocket = new WebSocket(wsUrl);
    
    chatSocket.onmessage = function(e) {
        const data = JSON.parse(e.data);
        if (data.type === 'message') {
            receiveNewMessage(data);
        }
    };
    
    chatSocket.onerror = function(e) {
        console.error('WebSocket error:', e);
    };
}

// Load chat messages - using OLD CSS classes
function loadChatMessages(room) {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    
    const messages = room.messages || [];
    const currentUserId = JSON.parse(localStorage.getItem('user') || '{}').id;

    if (messages.length === 0) {
        container.innerHTML = `
            <div class="empty-chat">
                <i class="fas fa-comment-dots"></i>
                <p>No messages yet. Start the conversation!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = messages.map(msg => {
        const isSent = msg.sender === currentUserId;
        const senderName = msg.sender_name || (isSent ? 'You' : 'Other');
        
        // تعريف readStatus هنا داخل الـ map بعد isSent و msg
        const readStatus = isSent && msg.is_read ? '✓✓' : (isSent ? '✓' : '');
        const readStatusClass = isSent && msg.is_read ? 'check-double' : (isSent ? 'check-single' : '');
        
        return `
            <div class="message ${isSent ? 'sent' : 'received'}">
                <div class="message-content">
                    ${!isSent ? `<p style="font-weight: 600; margin-bottom: 0.2rem;">${escapeHtml(senderName)}</p>` : ''}
                    <p>${escapeHtml(msg.content)}</p>
                </div>
                <div class="message-footer">
                    <span class="message-time">${formatMessageTime(msg.sent_at || msg.time)}</span>
                    ${readStatus ? `<span class="read-indicator ${readStatusClass}">${readStatus}</span>` : ''}
                </div>
            </div>
        `;
    }).join('');
    
    container.scrollTop = container.scrollHeight;
}

// Format message time
function formatMessageTime(timeStr) {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 86400000) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diff < 172800000) {
        return 'Yesterday';
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// Send message via API and WebSocket
async function sendMessage() {
    if (!currentChatRoom) return;
    
    const input = document.getElementById('chatMessageInput');
    const content = input.value.trim();
    if (!content) return;
    
    const sendBtn = document.querySelector('#chat .btn-primary');
    input.disabled = true;
    if (sendBtn) sendBtn.disabled = true;
    
    try {
        const newMessage = await apiRequest('messages/', 'POST', {
            conversation: currentChatRoom.id,
            content: content
        }, true);
        
        const currentUserId = JSON.parse(localStorage.getItem('user') || '{}').id;
        const newMsg = {
            id: newMessage.id,
            sender: currentUserId,
            sender_name: 'You',
            content: content,
            sent_at: new Date().toISOString(),
            is_read: false
        };
        
        if (!currentChatRoom.messages) currentChatRoom.messages = [];
        currentChatRoom.messages.push(newMsg);
        currentChatRoom.last_message = { content: content, sent_at: new Date().toISOString() };
        
        loadChatMessages(currentChatRoom);
        input.value = '';
        
        if (chatSocket && chatSocket.readyState === WebSocket.OPEN) {
            chatSocket.send(JSON.stringify({ 'message': content }));
        }
        
        const roomIndex = chatRooms.findIndex(r => r.id === currentChatRoom.id);
        if (roomIndex !== -1) {
            chatRooms[roomIndex].last_message = { content: content, sent_at: new Date().toISOString() };
            loadChatRooms();
        }
        
    } catch (error) {
        console.error('Failed to send message:', error);
        showToast('Failed to send message', 'error');
        input.value = content;
    } finally {
        input.disabled = false;
        if (sendBtn) sendBtn.disabled = false;
        input.focus();
    }
}

// Receive new message via WebSocket
function receiveNewMessage(data) {
    if (!currentChatRoom) return;
    
    const currentUserId = JSON.parse(localStorage.getItem('user') || '{}').id;
    if (data.sender_id === currentUserId) return;
    
    const newMessage = {
        id: Date.now(),
        sender: data.sender_id,
        sender_name: data.sender_name,
        content: data.message,
        sent_at: data.timestamp,
        is_read: false
    };
    
    currentChatRoom.messages.push(newMessage);
    currentChatRoom.last_message = { content: data.message, sent_at: data.timestamp };
    currentChatRoom.unread_count = (currentChatRoom.unread_count || 0) + 1;
    
    loadChatMessages(currentChatRoom);
    updateChatUnreadCount();
}

// Update chat unread count in UI
async function updateChatUnreadCount() {
    try {
        const response = await apiRequest('conversations/unread-total/', 'GET', null, true);
        const totalUnread = response.unread_count || 0;
        
        const chatBadge = document.getElementById('notificationCount');
        if (chatBadge && totalUnread > 0) {
            const currentCount = parseInt(chatBadge.textContent) || 0;
            chatBadge.textContent = currentCount + totalUnread;
        }
        
        return totalUnread;
    } catch (error) {
        console.error('Failed to get unread count:', error);
        return 0;
    }
}

// Close chat
function closeChat() {
    if (chatSocket) {
        chatSocket.close();
        chatSocket = null;
    }
    
    document.getElementById('chatRoomsList').style.display = 'grid';
    document.getElementById('activeChat').style.display = 'none';
    currentChatRoom = null;
    loadChatRooms();
}

// Handle chat key press
function handleChatKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

// Open event chat
function openEventChat(eventId) {
    const room = chatRooms.find(r => r.eventId === eventId || r.event === eventId);
    if (room) {
        openChatRoom(room.id);
        showSection('chat');
    } else {
        showToast('Chat room not found', 'error');
    }
}

// Export functions
window.loadChatRooms = loadChatRooms;
window.openChatRoom = openChatRoom;
window.sendMessage = sendMessage;
window.handleChatKeyPress = handleChatKeyPress;
window.closeChat = closeChat;
window.updateChatUnreadCount = updateChatUnreadCount;
window.openEventChat = openEventChat;