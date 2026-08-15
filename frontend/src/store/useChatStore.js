import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useChatStore = create((set, get) => ({
  messages: [],
  contacts: [],
  conversations: [],
  selectedConversation: null, // { _id: conversationId, user: userObj }
  isContactsLoading: false,
  isMessagesLoading: false,
  isConversationsLoading: false,
  typingUsers: {}, // { conversationId: [userIds] }

  getContacts: async () => {
    set({ isContactsLoading: true });
    try {
      const res = await axiosInstance.get("/contacts");
      set({ contacts: res.data });
    } catch (error) {
      toast.error(error.response?.data?.error || error.response?.data?.message || "Failed to load contacts");
    } finally {
      set({ isContactsLoading: false });
    }
  },

  getConversations: async () => {
    set({ isConversationsLoading: true });
    try {
      const res = await axiosInstance.get("/messages/conversations");
      set({ conversations: res.data });
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to load conversations");
    } finally {
      set({ isConversationsLoading: false });
    }
  },

  startConversation: async (contactId, userObj) => {
    try {
      const res = await axiosInstance.post(`/messages/start-direct/${contactId}`);
      const conversationId = res.data.conversationId;
      set({ selectedConversation: { _id: conversationId, user: userObj } });
      get().getMessages(conversationId);
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to start conversation");
    }
  },

  addContact: async (email) => {
    try {
      const searchRes = await axiosInstance.post("/contacts/search", { email });
      if (searchRes.data) {
        const addRes = await axiosInstance.post("/contacts/add", { contactId: searchRes.data._id });
        set({ contacts: [addRes.data, ...get().contacts] });
        toast.success("Contact added successfully");
        
        // Immediately start a conversation with them so they show up in the sidebar
        await get().startConversation(searchRes.data._id, searchRes.data);
        await get().getConversations();
        
        return true;
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to add contact");
      return false;
    }
  },

  getMessages: async (conversationId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${conversationId}`);
      set({ messages: res.data });
      // Mark as read when loading messages
      get().markConversationAsRead(conversationId);
    } catch (error) {
      toast.error(error.response?.data?.error || error.response?.data?.message || "Failed to load messages");
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  markConversationAsRead: async (conversationId) => {
    try {
      await axiosInstance.post(`/messages/mark-read/${conversationId}`);
      // Update local unread counts in conversations
      const updatedConversations = get().conversations.map(conv => 
        conv._id === conversationId ? { ...conv, unreadCount: 0 } : conv
      );
      set({ conversations: updatedConversations });
    } catch (error) {
      console.error("Failed to mark conversation as read", error);
    }
  },

  sendMessage: async (messageData) => {
    const { selectedConversation, messages } = get();
    if (!selectedConversation) return;
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedConversation._id}`, messageData);
      set({ messages: [...messages, res.data] });
      // update conversation list lastMessageAt
      get().getConversations();
    } catch (error) {
      toast.error(error.response?.data?.error || error.response?.data?.message || "Failed to send message");
    }
  },

  createGroup: async (groupName, memberIds) => {
    try {
      const res = await axiosInstance.post("/messages/group/create", { groupName, memberIds });
      toast.success("Group created successfully");
      get().getConversations();
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to create group");
      return null;
    }
  },

  addGroupMember: async (conversationId, userId) => {
    try {
      await axiosInstance.post(`/messages/group/${conversationId}/add`, { userId });
      toast.success("Member added to group");
      get().getConversations();
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to add member");
    }
  },

  leaveGroup: async (conversationId) => {
    try {
      await axiosInstance.post(`/messages/group/${conversationId}/leave`);
      toast.success("Left group");
      set({ selectedConversation: null });
      get().getConversations();
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to leave group");
    }
  },

  updateGroup: async (conversationId, updates) => {
    try {
      await axiosInstance.put(`/messages/group/${conversationId}/update`, updates);
      toast.success("Group updated");
      get().getConversations();
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to update group");
    }
  },

  reactToMessage: async (messageId, emoji) => {
    try {
      const res = await axiosInstance.post(`/messages/${messageId}/react`, { emoji });
      const { messages } = get();
      set({
        messages: messages.map(msg => 
          msg._id === messageId ? { ...msg, reactions: res.data } : msg
        )
      });
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to react");
    }
  },

  editMessage: async (messageId, text) => {
    try {
      const res = await axiosInstance.put(`/messages/${messageId}/edit`, { text });
      const { messages } = get();
      set({
        messages: messages.map(msg => 
          msg._id === messageId ? { ...msg, text: res.data.text, isEdited: true } : msg
        )
      });
      toast.success("Message edited");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to edit message");
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await axiosInstance.delete(`/messages/${messageId}/delete`);
      const { messages } = get();
      set({
        messages: messages.filter(msg => msg._id !== messageId)
      });
      toast.success("Message deleted");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to delete message");
    }
  },

  pinMessage: async (messageId) => {
    try {
  pinConversation: async (conversationId) => {
    try {
      const res = await axiosInstance.post(`/messages/conversation/${conversationId}/pin`);
      const { isPinned } = res.data;
      
      set(state => {
        const updatedConversations = state.conversations.map(c => 
          c._id === conversationId ? { ...c, isPinned } : c
        );
        
        // Resort: pinned first, then recent
        updatedConversations.sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
        });

        return { conversations: updatedConversations };
      });
      
      toast.success(isPinned ? "Chat pinned" : "Chat unpinned");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to pin chat");
    }
  },

  renameConversation: async (conversationId, contactAlias) => {
    try {
      const res = await axiosInstance.put(`/messages/conversation/${conversationId}/rename`, { contactAlias });
      set(state => ({
        conversations: state.conversations.map(c => 
          c._id === conversationId ? { ...c, contactAlias: res.data.contactAlias } : c
        )
      }));
      toast.success("Contact renamed");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to rename contact");
    }
  },

  deleteConversation: async (conversationId) => {
    try {
      await axiosInstance.delete(`/messages/conversation/${conversationId}`);
      set(state => {
        const remaining = state.conversations.filter(c => c._id !== conversationId);
        return { 
          conversations: remaining,
          selectedConversation: state.selectedConversation?._id === conversationId ? null : state.selectedConversation,
          messages: state.selectedConversation?._id === conversationId ? [] : state.messages
        };
      });
      toast.success("Chat deleted");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to delete chat");
    }
  },

  emitTyping: () => {
    const { selectedConversation } = get();
    const socket = useAuthStore.getState().socket;
    if (!selectedConversation || !socket) return;
    const toUserIds = selectedConversation.user ? [selectedConversation.user._id] : [];
    socket.emit("typing", { conversationId: selectedConversation._id, toUserIds });
  },

  emitStopTyping: () => {
    const { selectedConversation } = get();
    const socket = useAuthStore.getState().socket;
    if (!selectedConversation || !socket) return;
    const toUserIds = selectedConversation.user ? [selectedConversation.user._id] : [];
    socket.emit("stopTyping", { conversationId: selectedConversation._id, toUserIds });
  },

  subscribeToMessages: () => {
    const { selectedConversation } = get();
    if (!selectedConversation) return;

    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    socket.on("newMessage", (newMessage) => {
      // Check if message belongs to current conversation
      if (newMessage.conversationId !== selectedConversation._id) {
          // If we aren't viewing it, at least refresh the conversations list
          get().getConversations();
          return;
      }

      set({
        messages: [...get().messages, newMessage],
      });
      // automatically mark as read if we are viewing it
      get().markConversationAsRead(selectedConversation._id);
      get().getConversations();
    });

    socket.on("messagesRead", ({ conversationId, readByUserId }) => {
      if (conversationId === selectedConversation._id) {
        // Update local messages to show they've been read
        const updatedMessages = get().messages.map(msg => {
          if (!msg.readBy.includes(readByUserId)) {
            return { ...msg, readBy: [...msg.readBy, readByUserId] };
          }
          return msg;
        });
        set({ messages: updatedMessages });
      }
    });

    socket.on("typing", ({ conversationId, userId }) => {
      set((state) => {
        const currentTyping = state.typingUsers[conversationId] || [];
        if (!currentTyping.includes(userId)) {
          return { typingUsers: { ...state.typingUsers, [conversationId]: [...currentTyping, userId] } };
        }
        return state;
      });
    });

    socket.on("stopTyping", ({ conversationId, userId }) => {
      set((state) => {
        const currentTyping = state.typingUsers[conversationId] || [];
        return { 
          typingUsers: { 
            ...state.typingUsers, 
            [conversationId]: currentTyping.filter(id => id !== userId) 
          } 
        };
      });
    });

    socket.on("messagesRead", ({ conversationId, readByUserId }) => {
      const { selectedConversation, messages } = get();
      if (selectedConversation && selectedConversation._id === conversationId) {
        set({
          messages: messages.map(msg => 
            msg.readBy.includes(readByUserId) ? msg : { ...msg, readBy: [...msg.readBy, readByUserId] }
          )
        });
      }
    });

    socket.on("messageReaction", ({ messageId, reactions }) => {
      const { messages } = get();
      set({
        messages: messages.map(msg => 
          msg._id === messageId ? { ...msg, reactions } : msg
        )
      });
    });

    socket.on("messageEdited", (editedMessage) => {
      const { messages } = get();
      set({
        messages: messages.map(msg => 
          msg._id === editedMessage._id ? editedMessage : msg
        )
      });
    });

    socket.on("messageDeleted", ({ messageId }) => {
      const { messages } = get();
      set({
        messages: messages.filter(msg => msg._id !== messageId)
      });
    });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    socket.off("newMessage");
    socket.off("typing");
    socket.off("stopTyping");
    socket.off("messagesRead");
    socket.off("messageReaction");
    socket.off("messageEdited");
    socket.off("messageDeleted");
  },

  subscribeToProfileUpdates: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    
    socket.on("userUpdated", (updatedUser) => {
      set((state) => {
        // update contacts if needed
        const newContacts = state.contacts.map((c) =>
          c._id === updatedUser._id ? { ...c, ...updatedUser } : c
        );
        
        return {
          contacts: newContacts,
          selectedConversation:
            state.selectedConversation?.user?._id === updatedUser._id 
              ? { ...state.selectedConversation, user: { ...state.selectedConversation.user, ...updatedUser } } 
              : state.selectedConversation,
        };
      });
    });
  },

  unsubscribeFromProfileUpdates: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    socket.off("userUpdated");
  },

  setSelectedConversation: (selectedConversation) => set({ selectedConversation }),
}));