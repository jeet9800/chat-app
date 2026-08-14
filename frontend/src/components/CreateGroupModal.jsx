import { useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { Users, X } from "lucide-react";
import toast from "react-hot-toast";

const CreateGroupModal = ({ isOpen, onClose }) => {
  const { contacts, createGroup } = useChatStore();
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  if (!isOpen) return null;

  const toggleMember = (contactId) => {
    setSelectedMembers((prev) =>
      prev.includes(contactId) ? prev.filter((id) => id !== contactId) : [...prev, contactId]
    );
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!groupName.trim() || selectedMembers.length === 0) {
      toast.error("Please provide a group name and select at least one member");
      return;
    }

    setIsCreating(true);
    const success = await createGroup(groupName.trim(), selectedMembers);
    if (success) {
      setGroupName("");
      setSelectedMembers([]);
      onClose();
    }
    setIsCreating(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-base-100 rounded-lg p-6 w-full max-w-md shadow-xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-base-content/60 hover:text-base-content"
        >
          <X size={20} />
        </button>

        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Users className="text-primary" />
          Create Group
        </h2>

        <form onSubmit={handleCreate}>
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text">Group Name</span>
            </label>
            <input
              type="text"
              placeholder="E.g. Weekend Plans"
              className="input input-bordered"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              disabled={isCreating}
            />
          </div>

          <div className="mb-4">
            <label className="label">
              <span className="label-text">Select Members</span>
            </label>
            <div className="max-h-48 overflow-y-auto border border-base-300 rounded-lg p-2 bg-base-200/50">
              {contacts.map((contact) => (
                <label key={contact._id} className="cursor-pointer flex items-center gap-3 p-2 hover:bg-base-300 rounded-lg transition-colors">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm checkbox-primary"
                    checked={selectedMembers.includes(contact._id)}
                    onChange={() => toggleMember(contact._id)}
                    disabled={isCreating}
                  />
                  <div className="avatar">
                    <div className="w-8 h-8 rounded-full bg-base-300 flex items-center justify-center text-sm font-medium">
                      {contact.profilePic ? (
                        <img src={contact.profilePic} alt={contact.fullName || contact.fullname} />
                      ) : (
                        (contact.fullName || contact.fullname || "?").charAt(0).toUpperCase()
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-medium">{contact.fullName || contact.fullname}</span>
                </label>
              ))}
              {contacts.length === 0 && (
                <p className="text-center text-xs text-base-content/60 p-2">No contacts available to add.</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={isCreating || !groupName.trim() || selectedMembers.length === 0}
          >
            {isCreating ? "Creating..." : "Create Group"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateGroupModal;
