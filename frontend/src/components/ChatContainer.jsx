import { useChatStore } from "../store/useChatStore";
import { useEffect, useRef, useState } from "react";
import { CheckCheck, SmilePlus, MoreVertical, Copy, Edit2, Trash2, Pin, PinOff, X } from "lucide-react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import toast from "react-hot-toast";

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    selectedConversation,
    subscribeToMessages,
    unsubscribeFromMessages,
    reactToMessage,
    editMessage,
    deleteMessage,
    pinMessage,
  } = useChatStore();
  const [activeReactionMessageId, setActiveReactionMessageId] = useState(null);
  const [activeMenuMessageId, setActiveMenuMessageId] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editString, setEditString] = useState("");
  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);
  const pinnedMessageRef = useRef(null);

  useEffect(() => {
    if (selectedConversation) {
      getMessages(selectedConversation._id);
      subscribeToMessages();
    }

    return () => unsubscribeFromMessages();
  }, [selectedConversation?._id, getMessages, subscribeToMessages, unsubscribeFromMessages]);

  useEffect(() => {
    if (messageEndRef.current && messages) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleCopy = (text) => {
    if (text) {
      navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard");
    }
    setActiveMenuMessageId(null);
  };

  const handleEditSubmit = (e, messageId) => {
    e.preventDefault();
    if (!editString.trim()) return;
    editMessage(messageId, editString);
    setEditingMessageId(null);
    setEditString("");
  };

  const scrollToMessage = (msgId) => {
    const el = document.getElementById(`message-${msgId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  const selectedUser = selectedConversation?.user;
  const isGroup = selectedConversation?.isGroup;
  const pinnedMessage = messages.find(m => m._id === selectedConversation?.pinnedMessageId);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-base-200">
      <ChatHeader />

      {/* Pinned Message Banner */}
      {pinnedMessage && (
        <div 
          className="bg-base-300 border-b border-base-100 p-2 px-4 flex items-center justify-between cursor-pointer hover:bg-base-200 transition-colors z-10 shadow-sm"
          onClick={() => scrollToMessage(pinnedMessage._id)}
        >
          <div className="flex items-center gap-2 overflow-hidden">
            <Pin size={16} className="text-primary flex-shrink-0" />
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs text-primary font-semibold">Pinned Message</span>
              <span className="text-sm truncate opacity-80">{pinnedMessage.text || "Image"}</span>
            </div>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); pinMessage(pinnedMessage._id); }}
            className="btn btn-ghost btn-xs btn-circle"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((message) => {
          const isMine = message.senderId === authUser._id;
          const sender = isMine ? authUser : selectedConversation.participants?.find(p => p._id === message.senderId) || selectedUser;
          
          return (
          <div
            key={message._id}
            id={`message-${message._id}`}
            className={`chat ${isMine ? "chat-end" : "chat-start"} group/msg relative`}
            ref={messageEndRef}
          >
            {/* Hide avatars in 1-on-1 chats */}
            {isGroup && (
              <div className="chat-image avatar">
                <div className="size-8 rounded-full border">
                    {sender?.profilePic ? (
                      <img src={sender.profilePic} alt="profile pic" />
                    ) : (
                      <div className="w-full h-full bg-base-300 flex items-center justify-center text-sm font-medium text-base-content rounded-full">
                        {(sender?.fullName || sender?.fullname || "?").charAt(0).toUpperCase()}
                      </div>
                    )}
                </div>
              </div>
            )}
            
            {isGroup && !isMine && (
              <div className="chat-header mb-1 text-xs opacity-75 font-semibold ml-1">
                {sender?.fullName || sender?.fullname}
              </div>
            )}

            <div className={`chat-bubble flex flex-col relative group max-w-[80%] md:max-w-[70%] ${
              isMine 
                ? "bg-green-600 text-white" // WhatsApp-like green
                : "bg-base-100 text-base-content shadow-sm" // White/gray for others
            }`}>
              
              {/* Message Options Menu */}
              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="dropdown dropdown-end dropdown-hover">
                  <div tabIndex={0} role="button" className="btn btn-xs btn-ghost btn-circle text-current opacity-70 hover:opacity-100">
                    <MoreVertical size={14} />
                  </div>
                  <ul tabIndex={0} className="dropdown-content z-[100] menu p-2 shadow bg-base-100 text-base-content rounded-box w-40">
                    <li><button onClick={() => handleCopy(message.text)}><Copy size={14}/> Copy</button></li>
                    <li><button onClick={() => pinMessage(message._id)}><Pin size={14}/> {selectedConversation.pinnedMessageId === message._id ? 'Unpin' : 'Pin'}</button></li>
                    {isMine && (
                      <>
                        <li><button onClick={() => {
                          setEditingMessageId(message._id);
                          setEditString(message.text || "");
                        }}><Edit2 size={14}/> Edit</button></li>
                        <li><button onClick={() => deleteMessage(message._id)} className="text-error"><Trash2 size={14}/> Delete</button></li>
                      </>
                    )}
                  </ul>
                </div>
              </div>

              {message.image && (
                <img
                  src={message.image}
                  alt="Attachment"
                  className="sm:max-w-[200px] rounded-md mb-2 mt-2"
                />
              )}
              
              {editingMessageId === message._id ? (
                <form onSubmit={(e) => handleEditSubmit(e, message._id)} className="mt-2 mb-1 flex items-center gap-2">
                  <input 
                    type="text" 
                    value={editString}
                    onChange={(e) => setEditString(e.target.value)}
                    className="input input-sm input-bordered bg-base-100 text-base-content w-full" 
                    autoFocus
                  />
                  <button type="submit" className="btn btn-sm btn-circle btn-primary"><CheckCheck size={14}/></button>
                  <button type="button" onClick={() => setEditingMessageId(null)} className="btn btn-sm btn-circle btn-ghost"><X size={14}/></button>
                </form>
              ) : (
                message.text && <p className="pr-6 break-words">{message.text}</p>
              )}

              {/* Reaction button (shows on hover of the whole chat block) */}
              <div className={`absolute top-1/2 -translate-y-1/2 ${message.senderId === authUser._id ? '-left-10' : '-right-10'} opacity-0 group-hover/msg:opacity-100 transition-opacity z-10`}>
                <button 
                  onClick={() => setActiveReactionMessageId(activeReactionMessageId === message._id ? null : message._id)}
                  className="btn btn-circle btn-xs btn-ghost bg-base-200 shadow-sm text-base-content"
                >
                  <SmilePlus size={14} />
                </button>
                
                {/* Quick reaction picker */}
                {activeReactionMessageId === message._id && (
                  <div className={`absolute top-8 ${message.senderId === authUser._id ? 'right-0' : 'left-0'} bg-base-200 rounded-full shadow-lg p-1 flex gap-1 z-20`}>
                    {["👍", "❤️", "😂", "😮", "😢"].map(emoji => (
                      <button 
                        key={emoji}
                        onClick={() => {
                          reactToMessage(message._id, emoji);
                          setActiveReactionMessageId(null);
                        }}
                        className="hover:bg-base-300 rounded-full w-8 h-8 flex items-center justify-center text-lg"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Reactions display */}
              {message.reactions && message.reactions.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1 -mb-2">
                  {Object.entries(
                    message.reactions.reduce((acc, r) => {
                      acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                      return acc;
                    }, {})
                  ).map(([emoji, count]) => {
                    const hasReacted = message.reactions.some(r => r.emoji === emoji && r.userId === authUser._id);
                    return (
                      <button
                        key={emoji}
                        onClick={() => reactToMessage(message._id, emoji)}
                        className={`text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1 ${hasReacted ? 'bg-base-300 text-base-content' : 'bg-base-200/50 text-base-content/80'}`}
                      >
                        <span>{emoji}</span>
                        <span className="text-[10px]">{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            
            <div className="chat-footer opacity-60 text-[10px] flex items-center gap-1 mt-1 ml-1">
              {formatMessageTime(message.createdAt)}
              {message.isEdited && <span className="italic opacity-70">(edited)</span>}
              {message.senderId === authUser._id && (
                <span className={message.readBy?.length > 0 && !message.readBy?.every(id => id === authUser._id) ? "text-green-500" : ""}>
                  <CheckCheck size={14} />
                </span>
              )}
            </div>
          </div>
          );
        })}
      </div>

      <MessageInput />
    </div>
  );
};
export default ChatContainer;