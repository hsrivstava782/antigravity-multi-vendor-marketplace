import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'react-toastify';
import { SOCKET_URL } from '../utils/constants';

export const useSocket = (userId: string | undefined) => {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!userId) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Connect to websocket server
    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Websocket connected, joining user room:', userId);
      socket.emit('join_room', userId);
    });

    // Listen to real-time notification events
    socket.on('notification', (data: { title: string; message: string; type: string }) => {
      console.log('Realtime notification received:', data);
      
      // Trigger user-facing Toast alert
      toast.info(`${data.title}: ${data.message}`, {
        position: 'top-right',
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: 'dark'
      });
    });

    socket.on('disconnect', () => {
      console.log('Websocket disconnected');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userId]);

  return socketRef.current;
};
