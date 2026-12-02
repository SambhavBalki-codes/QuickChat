import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "./AuthContext";
import toast from "react-hot-toast";

export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {

    const [messages, setMessages] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [unseenMessages, setUnseenMessages] = useState({});
    const [typingUsers, setTypingUsers] = useState({});
    const typingTimeouts = useRef({});

    const { socket, axios } = useContext(AuthContext);

    // Get all users
    const getUsers = async () => {
        try {

            const { data } = await axios.get("/api/messages/users");

            if (data.success) {
                setUsers(data.users);
                setUnseenMessages(data.unseenMessages);
            }

        } catch (error) {
            toast.error(error.message);
        }
    };

    // Get messages for selected user
    const getMessages = async (userId) => {
        try {

            const { data } = await axios.get(`/api/messages/${userId}`);

            if (data.success) {
                setMessages(data.messages);
            }

        } catch (error) {
            toast.error(error.message);
        }
    };

    // Send message
    const sendMessage = async (messageData) => {
        try {

            const { data } = await axios.post(
                `/api/messages/send/${selectedUser._id}`,
                messageData
            );

            if (data.success) {

                // FIX: use data.message not data.newMessage
                setMessages((prevMessages) => [
                    ...prevMessages,
                    data.message
                ]);

            } else {
                toast.error(data.message);
            }

        } catch (error) {
            toast.error(error.message);
        }
    };

    // Subscribe to socket messages
    const subscribeToMessages = () => {

        if (!socket) return;

        socket.on("newMessage", (newMessage) => {

            if (selectedUser && newMessage.senderId === selectedUser._id) {

                newMessage.seen = true;

                setMessages((prevMessages) => [
                    ...prevMessages,
                    newMessage
                ]);

                axios.put(`/api/messages/mark/${newMessage._id}`);

            } else {

                setUnseenMessages((prev) => ({
                    ...prev,
                    [newMessage.senderId]:
                        prev[newMessage.senderId]
                            ? prev[newMessage.senderId] + 1
                            : 1
                }));

            }

        });
    };

    // Unsubscribe
    const unsubscribeFromMessages = () => {
        if (socket) socket.off("newMessage");
    };

    useEffect(() => {

        subscribeToMessages();

        return () => unsubscribeFromMessages();

    }, [socket, selectedUser]);

    useEffect(() => {
        if (!socket) return;

        const handleTyping = (senderId) => {
            if (!senderId) return;

            setTypingUsers((prev) => ({ ...prev, [senderId]: true }));
            clearTimeout(typingTimeouts.current[senderId]);
            typingTimeouts.current[senderId] = setTimeout(() => {
                setTypingUsers((prev) => {
                    const next = { ...prev };
                    delete next[senderId];
                    return next;
                });
                delete typingTimeouts.current[senderId];
            }, 2500);
        };

        const handleStopTyping = (senderId) => {
            if (!senderId) return;

            clearTimeout(typingTimeouts.current[senderId]);
            delete typingTimeouts.current[senderId];
            setTypingUsers((prev) => {
                const next = { ...prev };
                delete next[senderId];
                return next;
            });
        };

        socket.on("typing", handleTyping);
        socket.on("stop typing", handleStopTyping);

        return () => {
            socket.off("typing", handleTyping);
            socket.off("stop typing", handleStopTyping);
            Object.values(typingTimeouts.current).forEach(clearTimeout);
            typingTimeouts.current = {};
        };
    }, [socket]);

    const value = {
        messages,
        users,
        selectedUser,
        typingUsers,
        getUsers,
        getMessages,
        sendMessage,
        setSelectedUser,
        unseenMessages,
        setUnseenMessages
    };

    return (
        <ChatContext.Provider value={value}>
            {children}
        </ChatContext.Provider>
    );
};