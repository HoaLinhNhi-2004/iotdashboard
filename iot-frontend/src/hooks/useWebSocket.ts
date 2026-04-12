import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
const SOCKET_URL = 'http://localhost:5000';
export const useWebSocket = () => {
    const [socket, setSocket] = useState<Socket | null>(null);
    useEffect(() => {
        const socketInstance = io(SOCKET_URL);
        socketInstance.on('connect', () => {
            console.log('🟢 Frontend đã kết nối WebSocket thành công!');
        });
        socketInstance.on('disconnect', () => {
            console.log('🔴 Frontend đã mất kết nối WebSocket!');
        });
        setSocket(socketInstance);
        return () => {
            socketInstance.disconnect();
        };
    }, []);
    return socket;
};
