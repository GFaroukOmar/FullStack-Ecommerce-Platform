import React from "react";
import  {useContext, useState } from 'react';
import Notification from "../components/Notification";
interface Notification {
    id:any;
    type:string;
    title:string
    message:string
}
interface NotificationContextType {
    addNotification:(type:string,title:string,message:string)=>void
    removeNotification:(notificationId:any)=>void
}

// Create a context for notifications
const NotificationContext = React.createContext<NotificationContextType>({} as NotificationContextType);

// Custom hook to use the notification context
export const useNotification = () =>  useContext(NotificationContext);

// Notification provider component
export const NotificationProvider = ({ children }:any) => {
    const [notifications, setNotifications] = useState<Notification[]>([]);

    const addNotification = (type:string,title:string,message:string) => {
        const id = Date.now(); // Unique ID based on timestamp
        setNotifications((prevNotifications:Notification[]) => [
            ...prevNotifications,
            { id, type, title, message }
        ]);
    };

    const removeNotification = (id:any) => {
        setNotifications((prevNotifications) =>
            prevNotifications.filter((notification) => notification.id !== id)
        );
    };

    return (
        <NotificationContext.Provider value={{ addNotification, removeNotification }}>
            {children}
            <div id="notifications">
                {notifications.map(({ id, type, title, message }) => (
                    <Notification
                        key={id}
                        type={type}
                        title={title}
                        message={message}
                        onClose={() => removeNotification(id)}
                    />
                ))}
            </div>
        </NotificationContext.Provider>
    );
};
