import { X, ChevronLeft } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";

const ChatHeader = () => {
  const { selectedConversation, setSelectedConversation, typingUsers } = useChatStore();
  const { onlineUsers } = useAuthStore();
  
  if (!selectedConversation) return null;

  const isGroup = selectedConversation.isGroup;
  const selectedUser = isGroup ? null : selectedConversation.participants?.[0] || selectedConversation.user;

  // For 1on1, we might not have selectedUser if we just selected a conv, wait:
  const rawName = isGroup ? selectedConversation.groupName : (selectedUser?.fullName || selectedUser?.fullname);
  const displayName = selectedConversation.contactAlias ? selectedConversation.contactAlias : rawName;
  const displayImage = isGroup ? selectedConversation.groupImage : selectedUser?.profilePic;

  const typingArray = typingUsers[selectedConversation._id] || [];
  const isTyping = typingArray.length > 0;

  return (
    <div className="p-2.5 border-b border-base-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Mobile back button */}
          <button 
            className="lg:hidden btn btn-sm btn-ghost btn-circle -ml-2" 
            onClick={() => setSelectedConversation(null)}
          >
            <ChevronLeft size={24} />
          </button>
          
          {/* Avatar */}
          <div className="avatar">
            <div className="size-10 rounded-full relative bg-base-300 flex items-center justify-center">
              {displayImage ? (
                <img src={displayImage} alt={displayName} />
              ) : (
                <span className="text-xl font-medium text-base-content">
                  {(displayName || "?").charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          {/* User / Group info */}
          <div>
            <h3 className="font-medium">{displayName}</h3>
            <p className={`text-sm ${isTyping ? 'text-primary font-medium italic' : 'text-base-content/70'}`}>
              {isTyping ? (isGroup ? "Someone is typing..." : "typing...") : (isGroup ? `${selectedConversation.participants?.length + 1} members` : (selectedUser && onlineUsers.includes(selectedUser._id) ? "Online" : "Offline"))}
            </p>
          </div>
        </div>

        {/* Close button */}
        <button onClick={() => setSelectedConversation(null)}>
          <X />
        </button>
      </div>
    </div>
  );
};
export default ChatHeader;