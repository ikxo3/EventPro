// ==================== CHAT ROOMS FUNCTIONS ====================



// Current active chat
let currentChatRoom = null;

function loadChatRooms() {
    const container = document.getElementById('chatRoomsList');
    if (!container) return;

    // استخدم chatRooms العامة
    if (!window.chatRooms || window.chatRooms.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-comments"></i>
                <p>No active chats</p>
            </div>
        `;
        return;
    }

    container.innerHTML = window.chatRooms.map(room => createChatRoomCard(room)).join('');
}

// Create chat room card
function createChatRoomCard(room) {
    const timeAgo = getTimeAgo(room.lastMessageTime);
    
    return `
        <div class="chat-room-card" onclick="openChatRoom(${room.id})">
            <div class="chat-room-avatar">
                <div class="user-avatar-mini" style="width: 50px; height: 50px; font-size: 1.3rem;">${room.clientAvatar}</div>
                ${room.unread > 0 ? `<span class="chat-unread-badge">${room.unread}</span>` : ''}
            </div>
            <div class="chat-room-info">
                <div class="chat-room-header">
                    <h4>${room.clientName}</h4>
                    <span class="chat-time">${timeAgo}</span>
                </div>
                <p class="chat-event"> ${room.eventName}</p>
                <p class="chat-last-message ${room.unread > 0 ? 'unread' : ''}">
                    ${room.lastMessage.length > 40 ? room.lastMessage.substring(0, 40) + '...' : room.lastMessage}
                </p>
            </div>
        </div>
    `;
}

// Open chat room
// Open chat room
// Open chat room
function openChatRoom(roomId) {
    const room = chatRooms.find(r => r.id === roomId);
    if (!room) return;
    
    currentChatRoom = room;
    
    // Mark messages as read
    room.unread = 0;
    
    document.getElementById('chatRoomsList').style.display = 'none';
    document.getElementById('activeChat').style.display = 'flex';
    document.getElementById('currentChatTitle').innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <div class="user-avatar-mini" style="width: 40px; height: 40px;">${room.clientAvatar}</div>
            <div>
                <h3 style="margin: 0; color: white;">${room.clientName}</h3>
                <p style="margin: 0; font-size: 0.8rem; color: rgba(255,255,255,0.7);">${room.eventName}</p>
            </div>
        </div>
    `;
    
    loadChatMessages(room);
    
    // Update both notification counts
    if (typeof updateNotificationCount === 'function') {
        updateNotificationCount();
    }
    if (typeof updateChatUnreadCount === 'function') {
        updateChatUnreadCount();
    }
}

// Load chat messages
function loadChatMessages(room) {
    const container = document.getElementById('chatMessages');
    
    container.innerHTML = room.messages.map(msg => createMessageHTML(msg, room)).join('');
    
    // Scroll to bottom
    container.scrollTop = container.scrollHeight;
}

// Create message HTML
function createMessageHTML(msg, room) {
    const isOrganiser = msg.sender === 'organiser';
    const time = formatMessageTime(msg.time);
    
    return `
        <div class="message ${isOrganiser ? 'sent' : 'received'}">
            ${!isOrganiser ? `
                <div class="message-avatar">
                    <div class="user-avatar-mini" style="width: 35px; height: 35px; font-size: 0.9rem;">${room.clientAvatar}</div>
                </div>
            ` : ''}
            <div class="message-content-wrapper">
                ${!isOrganiser ? `<span class="message-sender">${room.clientName}</span>` : ''}
                <div class="message-content">
                    <p>${msg.content}</p>
                    <span class="message-time">${time}</span>
                </div>
                ${msg.read ? '<i class="fas fa-check-double read-indicator" style="color: #34b7f1;"></i>' : ''}
            </div>
        </div>
    `;
}

// Format message time
function formatMessageTime(timeStr) {
    const date = new Date(timeStr);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 86400000) { // Less than 24 hours
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diff < 172800000) { // Less than 48 hours
        return 'Yesterday';
    } else {
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
}

// Get time ago string
function getTimeAgo(timeStr) {
    if (timeStr.includes(':')) {
        return timeStr; // Already formatted
    }
    
    const timeMap = {
        'Yesterday': 'Yesterday',
        '2 days ago': '2d',
        'Just now': 'Now'
    };
    
    return timeMap[timeStr] || timeStr;
}

// Send message
function sendMessage() {
    if (!currentChatRoom) return;
    
    const input = document.getElementById('chatMessageInput');
    const content = input.value.trim();
    
    if (!content) return;
    
    const newMessage = {
        id: currentChatRoom.messages.length + 1,
        sender: "organiser",
        senderName: "You",
        content: content,
        time: new Date().toISOString(),
        read: false
    };
    
    currentChatRoom.messages.push(newMessage);
    currentChatRoom.lastMessage = content;
    currentChatRoom.lastMessageTime = 'Just now';
    
    loadChatMessages(currentChatRoom);
    input.value = '';
    
    // Simulate reply after 2 seconds
    setTimeout(() => {
        const replyMessage = {
            id: currentChatRoom.messages.length + 1,
            sender: "client",
            senderName: currentChatRoom.clientName,
            content: getRandomReply(),
            time: new Date().toISOString(),
            read: false
        };
        
        currentChatRoom.messages.push(replyMessage);
        currentChatRoom.lastMessage = replyMessage.content;
        currentChatRoom.lastMessageTime = 'Just now';
        currentChatRoom.unread++;
        
        loadChatMessages(currentChatRoom);
        updateNotificationCount();
        showToast(`New message from ${currentChatRoom.clientName}`, 'info');
    }, 2000);
}

// Get random reply
function getRandomReply() {
    const replies = [
        "Great! Thanks for the update.",
        "I'll check and get back to you.",
        "Perfect! See you then.",
        "Thanks for letting me know.",
        "Sounds good!",
        "I appreciate your quick response."
    ];
    return replies[Math.floor(Math.random() * replies.length)];
}

// Handle chat key press
function handleChatKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

// Close chat
function closeChat() {
    document.getElementById('chatRoomsList').style.display = 'grid';
    document.getElementById('activeChat').style.display = 'none';
    currentChatRoom = null;
    loadChatRooms();
}

// Show chat section
function showChat() {
    showSection('chat');
    loadChatRooms();
}


// Update chat unread count
function updateChatUnreadCount() {
    const totalUnread = chatRooms.reduce((sum, room) => sum + (room.unread || 0), 0);
    const chatBadge = document.getElementById('chatUnreadBadge');
    const bottomBadge = document.getElementById('bottomChatBadge');
    
    if (chatBadge) {
        chatBadge.textContent = totalUnread;
        chatBadge.style.display = totalUnread > 0 ? 'flex' : 'none';
    }
    
    if (bottomBadge) {
        bottomBadge.textContent = totalUnread;
        bottomBadge.style.display = totalUnread > 0 ? 'flex' : 'none';
    }
}

// Export functions
window.showChat = showChat;
window.openChatRoom = openChatRoom;
window.sendMessage = sendMessage;
window.handleChatKeyPress = handleChatKeyPress;
window.closeChat = closeChat;
window.loadChatRooms = loadChatRooms;
window.updateChatUnreadCount = updateChatUnreadCount;
// Update notification count (from data.js)
function updateNotificationCount() {
    if (typeof window.updateNotificationCount === 'function') {
        window.updateNotificationCount();
    }
    updateChatUnreadCount();
}