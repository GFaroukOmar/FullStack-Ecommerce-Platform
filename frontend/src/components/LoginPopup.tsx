import React from "react";
import { useNavigate } from "react-router-dom";


interface LoginPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const LoginPopup: React.FC<LoginPopupProps> = ({ isOpen, onClose }) => {
    const navigate = useNavigate()
  if (!isOpen) return null;

  return (
    <div className="popup-overlay" onClick={onClose}>
      <div className="popup-container" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button className="popup-close" onClick={onClose}>✕</button>

        <div className="popup-content">
          <img
            src="https://via.placeholder.com/250x300"
            alt="left preview"
            className="popup-image"
          />

          <div className="popup-text">
            <h2>❤️ Save to Wishlist</h2>
            <p>
              Ever wish you could save all your fave fits & accessories in one place
              to come back to later? Almost like a ✨ wishlist ✨.
            </p>

            <div className="popup-buttons">
              <button onClick={()=>{
                onClose();
                navigate("/auth")}} className="btn-primary">Create Account</button>
              <button onClick={()=>{
                onClose();
                navigate("/auth?action=login")}} className="btn-secondary">Log In</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPopup;
