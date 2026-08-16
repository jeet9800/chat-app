import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import CreateGroupModal from "./CreateGroupModal";
import { Users, Search, UserPlus, UsersRound, MoreVertical, Edit2, Trash2, Pin } from "lucide-react";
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
  const [renamingConvId, setRenamingConvId] = useState(null);
  const [newAlias, setNewAlias] = useState("");

  const { pinConversation, renameConversation, deleteConversation } = useChatStore();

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
    <aside className={`h-full border-r border-base-300 flex flex-col transition-all duration-200 ${selectedConversation ? "hidden lg:flex" : "flex w-full"} lg:w-72`}>
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="size-6" />
            <span className="font-medium">Chats</span>
          </div>
          <button 
            onClick={() => setIsGroupModalOpen(true)}
            className="btn btn-circle btn-sm btn-ghost"
            title="Create Group"
          >
            <UsersRound size={18} />
          </button>
        </div>
        
        {/* Contact Discovery */}
        <form onSubmit={handleAddContact} className="flex items-center mb-3">
          <div className="join w-full">
            <input 
              type="email" 
              placeholder="Add user by email..." 
              className="input input-bordered input-sm join-item w-full bg-base-200 focus:outline-none" 
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-primary join-item" disabled={isSearching}>
              <UserPlus size={16} />
            </button>
          </div>
        </form>

        {/* Online filter toggle */}
        <div className="flex items-center gap-2">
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
          
          const rawName = isGroup ? conv.groupName : (user.fullName || user.fullname);
          const displayName = conv.contactAlias ? conv.contactAlias : rawName;
          const displayImage = isGroup ? conv.groupImage : user.profilePic;
          
          return (
            <button
              key={conv._id}
              className={`
                w-full py-2 px-3 flex items-center gap-3
                hover:bg-base-300 transition-colors relative group border-b border-base-200/50 last:border-0
                ${selectedConversation?._id === conv._id ? "bg-base-300" : ""}
              `}
            >
              <div 
                className="flex-1 flex items-center gap-3 min-w-0 cursor-pointer"
                onClick={() => {
                  if (isGroup) {
                    useChatStore.getState().setSelectedConversation(conv);
                  } else {
                    startConversation(user._id, user);
                  }
                }}
              >
              <div className="relative mx-auto lg:mx-0">
                {displayImage ? (
                  <img
                    src={displayImage}
                    alt={displayName}
                    className="size-10 object-cover rounded-full"
                  />
                ) : (
                  <div className="size-10 rounded-full bg-base-300 flex items-center justify-center text-lg font-medium text-base-content">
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

              {/* User info */}
              <div className="flex flex-col flex-1 text-left min-w-0">
                <div className="flex justify-between items-center w-full">
                  <div className="font-medium truncate flex items-center gap-1">
                    {conv.isPinned && <Pin size={12} className="text-primary" />}
                    {renamingConvId === conv._id ? (
                      <input 
                        type="text" 
                        value={newAlias}
                        onChange={(e) => setNewAlias(e.target.value)}
                        onBlur={() => {
                          renameConversation(conv._id, newAlias);
                          setRenamingConvId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            renameConversation(conv._id, newAlias);
                            setRenamingConvId(null);
                          } else if (e.key === "Escape") {
                            setRenamingConvId(null);
                          }
                        }}
                        autoFocus
                        className="input input-xs input-bordered w-full max-w-[120px]"
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <>
                        {displayName}
                        {!isGroup && user._id === authUser?._id ? " (You)" : ""}
                      </>
                    )}
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="badge badge-primary badge-sm ml-2">{conv.unreadCount}</div>
                  )}
                </div>
                <div className="text-sm text-zinc-400">
                  {isGroup ? `${conv.participants.length + 1} members` : (onlineUsers.includes(user._id) ? "Online" : "Offline")}
                </div>
              </div>
              </div>

              {/* Options menu */}
              <div className="dropdown dropdown-end opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                <div tabIndex={0} role="button" className="btn btn-xs btn-ghost btn-circle">
                  <MoreVertical size={14} />
                </div>
                <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-40 text-sm border border-base-300">
                  <li>
                    <button onClick={() => pinConversation(conv._id)}>
                      <Pin size={14}/> {conv.isPinned ? "Unpin" : "Pin"}
                    </button>
                  </li>
                  <li>
                    <button onClick={() => {
                      setNewAlias(conv.contactAlias || "");
                      setRenamingConvId(conv._id);
                    }}>
                      <Edit2 size={14}/> Rename
                    </button>
                  </li>
                  <li>
                    <button onClick={() => deleteConversation(conv._id)} className="text-error">
                      <Trash2 size={14}/> Delete
                    </button>
                  </li>
                </ul>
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