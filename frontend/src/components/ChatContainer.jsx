import { useChatStore } from "../store/useChatStore";
import { useEffect, useRef, useState } from "react";
import { CheckCheck, SmilePlus } from "lucide-react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    selectedConversation,
    subscribeToMessages,
    unsubscribeFromMessages,
    reactToMessage,
  } = useChatStore();
  const [activeReactionMessageId, setActiveReactionMessageId] = useState(null);
  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);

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

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => {
          const isMine = message.senderId === authUser._id;
          const sender = isMine ? authUser : selectedConversation.participants?.find(p => p._id === message.senderId) || selectedUser;
          
          return (
          <div
            key={message._id}
            className={`chat ${isMine ? "chat-end" : "chat-start"}`}
            ref={messageEndRef}
          >
            <div className=" chat-image avatar">
              <div className="size-10 rounded-full border">
                  {sender?.profilePic ? (
                    <img src={sender.profilePic} alt="profile pic" />
                  ) : (
                    <div className="w-full h-full bg-base-300 flex items-center justify-center text-lg font-medium text-base-content rounded-full">
                      {(sender?.fullName || sender?.fullname || "?").charAt(0).toUpperCase()}
                    </div>
                  )}
              </div>
            </div>
            
            {selectedConversation.isGroup && !isMine && (
              <div className="chat-header mb-1 text-xs opacity-75 font-semibold">
                {sender?.fullName || sender?.fullname}
              </div>
            )}

            <div className="chat-bubble flex flex-col relative group">
              {message.image && (
                <img
                  src={message.image}
                  alt="Attachment"
                  className="sm:max-w-[200px] rounded-md mb-2"
                />
              )}
              {message.text && <p>{message.text}</p>}

              {/* Reaction button (shows on hover) */}
              <div className={`absolute top-1/2 -translate-y-1/2 ${message.senderId === authUser._id ? '-left-10' : '-right-10'} opacity-0 group-hover:opacity-100 transition-opacity z-10`}>
                <button 
                  onClick={() => setActiveReactionMessageId(activeReactionMessageId === message._id ? null : message._id)}
                  className="btn btn-circle btn-xs btn-ghost bg-base-200 shadow-sm"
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
                <div className="flex flex-wrap gap-1 mt-1 -mb-1">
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
                        className={`text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1 ${hasReacted ? 'bg-primary/20 text-primary' : 'bg-base-300'}`}
                      >
                        <span>{emoji}</span>
                        <span className="text-[10px]">{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="chat-footer opacity-50 text-xs flex items-center gap-1 mt-1">
              {formatMessageTime(message.createdAt)}
              {message.senderId === authUser._id && (
                <span className={message.readBy?.includes(selectedUser?._id) ? "text-blue-500" : ""}>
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