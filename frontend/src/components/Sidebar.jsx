import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import CreateGroupModal from "./CreateGroupModal";
import { Users, Search, UserPlus, UsersRound } from "lucide-react";
import toast from "react-hot-toast";

const Sidebar = () => {
  const { 
    getConversations, 
    conversations, 
    selectedConversation, 
    startConversation, 
    isConversationsLoading, 
    subscribeToProfileUpdates, 
    unsubscribeFromProfileUpdates,
    addContact
  } = useChatStore();

  const { onlineUsers, authUser } = useAuthStore();
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);
  const [searchEmail, setSearchEmail] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);

  useEffect(() => {
    getConversations();
    subscribeToProfileUpdates();

    return () => unsubscribeFromProfileUpdates();
  }, [getConversations, subscribeToProfileUpdates, unsubscribeFromProfileUpdates]);

  const filteredConversations = showOnlineOnly
    ? conversations.filter((conv) => onlineUsers.includes(conv.participants[0]?._id))
    : conversations;

  const handleAddContact = async (e) => {
    e.preventDefault();
    if (!searchEmail.trim()) return;
    setIsSearching(true);
    const success = await addContact(searchEmail);
    if (success) {
      setSearchEmail("");
    }
    setIsSearching(false);
  };

  if (isConversationsLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-20 lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="size-6" />
            <span className="font-medium hidden lg:block">Chats</span>
          </div>
          <button 
            onClick={() => setIsGroupModalOpen(true)}
            className="btn btn-circle btn-sm btn-ghost hidden lg:flex"
            title="Create Group"
          >
            <UsersRound size={18} />
          </button>
        </div>
        
        {/* Contact Discovery */}
        <form onSubmit={handleAddContact} className="hidden lg:flex items-center gap-2 mb-3">
          <input 
            type="email" 
            placeholder="Add user by email..." 
            className="input input-bordered input-sm w-full" 
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
          />
          <button type="submit" className="btn btn-sm btn-square btn-primary" disabled={isSearching}>
            <UserPlus size={16} />
          </button>
        </form>

        {/* Online filter toggle */}
        <div className="hidden lg:flex items-center gap-2">
          <label className="cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={showOnlineOnly}
              onChange={(e) => setShowOnlineOnly(e.target.checked)}
              className="checkbox checkbox-sm"
            />
            <span className="text-sm">Show online only</span>
          </label>
          <span className="text-xs text-zinc-500">({onlineUsers.length - 1} online)</span>
        </div>
      </div>

      <div className="overflow-y-auto w-full py-3">
        {filteredConversations.map((conv) => {
          const isGroup = conv.isGroup;
          const user = conv.participants[0];
          if (!isGroup && !user) return null; // Defensive check
          
          const displayName = isGroup ? conv.groupName : (user.fullName || user.fullname);
          const displayImage = isGroup ? conv.groupImage : user.profilePic;
          
          return (
            <button
              key={conv._id}
              onClick={() => {
                if (isGroup) {
                  useChatStore.getState().setSelectedConversation(conv);
                } else {
                  startConversation(user._id, user);
                }
              }}
              className={`
                w-full p-3 flex items-center gap-3
                hover:bg-base-300 transition-colors
                ${selectedConversation?._id === conv._id ? "bg-base-300 ring-1 ring-base-300" : ""}
              `}
            >
              <div className="relative mx-auto lg:mx-0">
                {displayImage ? (
                  <img
                    src={displayImage}
                    alt={displayName}
                    className="size-12 object-cover rounded-full"
                  />
                ) : (
                  <div className="size-12 rounded-full bg-base-300 flex items-center justify-center text-xl font-medium text-base-content">
                    {(displayName || "?").charAt(0).toUpperCase()}
                  </div>
                )}
                {!isGroup && onlineUsers.includes(user._id) && (
                  <span
                    className="absolute bottom-0 right-0 size-3 bg-green-500 
                    rounded-full ring-2 ring-zinc-900"
                  />
                )}
              </div>

              {/* User info - only visible on larger screens */}
              <div className="hidden lg:flex flex-col flex-1 text-left min-w-0">
                <div className="flex justify-between items-center w-full">
                  <div className="font-medium truncate">
                    {displayName}
                    {!isGroup && user._id === authUser?._id ? " (You)" : ""}
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="badge badge-primary badge-sm ml-2">{conv.unreadCount}</div>
                  )}
                </div>
                <div className="text-sm text-zinc-400">
                  {isGroup ? `${conv.participants.length + 1} members` : (onlineUsers.includes(user._id) ? "Online" : "Offline")}
                </div>
              </div>
            </button>
          );
        })}

        {filteredConversations.length === 0 && (
          <div className="text-center text-zinc-500 py-4">No chats found. Add a contact above!</div>
        )}
      </div>

      <CreateGroupModal 
        isOpen={isGroupModalOpen} 
        onClose={() => setIsGroupModalOpen(false)} 
      />
    </aside>
  );
};
export default Sidebar;