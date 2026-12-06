import React, { useState } from "react";
import { Rating, TextField, Button } from "@mui/material";
import "../style/CreateReviewPopup.css";
import { createUserReview } from "../api";

type CreateReviewPopupProps = {
  isOpen: boolean;
  onClose: () => void;
//   onSubmit : ()=>void
  onCreated?: () => void; // callback to refresh reviews after creation
  productId:number | null
};

const CreateReviewPopup: React.FC<CreateReviewPopupProps> = ({
  isOpen,
  onClose,
//   onSubmit,
  onCreated,
  productId
}) => {
  const [title, setTitle] = useState<string | null>("");
  const [comment, setComment] = useState<string | null>("");
  const [rating, setRating] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    if (!productId){
        throw new Error("no product selected for review")
    }
    e.preventDefault();
    if (!rating || !title || !comment) return;

    setLoading(true);
    try {
        
      const res = await createUserReview(productId,title,comment,rating)
        
      if (!res) throw new Error("Failed to create review");

      setTitle("");
      setComment("");
      setRating(0);
      if (onCreated) onCreated();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="popup-overlay">
      <div className="popup-content">
        <div className="popup-header">
          <h2>Write a Review</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <form className="popup-body" onSubmit={handleSubmit}>
          <TextField
            label="Title"
            variant="outlined"
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            margin="normal"
            // required
          />

          <TextField
            label="Comment"
            variant="outlined"
            fullWidth
            multiline
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            margin="normal"
            required
          />

          <div className="rating-section">
            <span>Rating:</span>
            <Rating
              name="review-rating"
              value={rating}
              onChange={(_, newValue) => setRating(newValue)}
            />
          </div>

          <div className="actions">
            <Button type="submit" variant="contained" color="primary" disabled={loading}>
              {loading ? "Submitting..." : "Submit"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateReviewPopup;
