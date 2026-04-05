import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

// Trỏ thẳng đến cổng 5000 của Backend
const SOCKET_URL = 'http://localhost:5000';

export const useWebSocket = () => {
    const [socket, setSocket] = useState<Socket | null>(null);

    useEffect(() => {
        // Khởi tạo kết nối khi ứng dụng (hoặc Component) mở lên
        const socketInstance = io(SOCKET_URL);

        socketInstance.on('connect', () => {
            console.log('🟢 Frontend đã kết nối WebSocket thành công!');
        });

        socketInstance.on('disconnect', () => {
            console.log('🔴 Frontend đã mất kết nối WebSocket!');
        });

        setSocket(socketInstance);

        // Hàm dọn dẹp: Tự động ngắt kết nối khi tắt trang web để chống tràn bộ nhớ (Memory Leak)
        return () => {
            socketInstance.disconnect();
        };
    }, []);

    // Trả ra đầu cắm socket để các trang khác lấy dùng
    return socket;
};