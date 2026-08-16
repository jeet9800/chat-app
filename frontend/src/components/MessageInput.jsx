import { useRef, useState, useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import { Image, Send, X, Smile, Mic, Square, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import EmojiPicker from "emoji-picker-react";

const MessageInput = () => {
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState(null);

  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);

  const { sendMessage, emitTyping, emitStopTyping } = useChatStore();

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, [isRecording]);

  const handleEmojiClick = (emojiObject) => {
    setText((prev) => prev + emojiObject.emoji);
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    emitTyping();
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitStopTyping();
    }, 2000);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        if (audioChunksRef.current.length === 0) return;
        const mimeType = mediaRecorderRef.current.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          let base64Audio = reader.result;
          // Remove codecs from base64 data URI to prevent Cloudinary upload errors
          base64Audio = base64Audio.replace(/; *codecs=[^;]*/g, "");
          setRecordedAudio(base64Audio);
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      toast.error("Microphone permission denied or unsupported.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerIntervalRef.current);
      // If it was too short (less than 1 sec), we might want to cancel it, but let's allow it for now.
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerIntervalRef.current);
      setRecordedAudio(null);
      audioChunksRef.current = [];
    } else if (recordedAudio) {
      setRecordedAudio(null);
    }
  };

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!text.trim() && !imagePreview && !recordedAudio) return;

    try {
      await sendMessage({
        text: text.trim(),
        image: imagePreview,
        audio: recordedAudio,
      });

      setText("");
      setImagePreview(null);
      setRecordedAudio(null);
      setShowEmojiPicker(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const showSendButton = text.trim().length > 0 || imagePreview || recordedAudio;

  return (
    <div className="p-2 sm:p-4 w-full bg-base-100 border-t border-base-300">
      {imagePreview && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
            />
            <button
              onClick={removeImage}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300 flex items-center justify-center"
              type="button"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      )}

      {recordedAudio && !isRecording && (
        <div className="mb-3 flex items-center gap-3 bg-base-200 p-3 rounded-lg">
          <audio src={recordedAudio} controls className="h-10" />
          <button onClick={cancelRecording} type="button" className="btn btn-circle btn-sm btn-ghost text-red-500">
            <Trash2 size={18} />
          </button>
        </div>
      )}

      <form onSubmit={handleSendMessage} className="flex items-end gap-2">
        <div className="flex-1 flex items-end gap-2 relative bg-base-200 rounded-2xl p-1 sm:p-2">
          
          {!isRecording ? (
            <>
              <button
                type="button"
                className="btn btn-circle btn-sm sm:btn-md btn-ghost text-zinc-400 mb-0.5"
                onClick={() => setShowEmojiPicker((prev) => !prev)}
              >
                <Smile size={20} />
              </button>
              
              {showEmojiPicker && (
                <div className="absolute bottom-16 left-0 z-50">
                  <EmojiPicker onEmojiClick={handleEmojiClick} theme="dark" width={300} height={400} />
                </div>
              )}

              <textarea
                className="w-full bg-transparent border-none focus:outline-none focus:ring-0 resize-none py-2 px-1 text-sm sm:text-base max-h-32 overflow-y-auto"
                placeholder="Type a message..."
                value={text}
                onChange={handleTyping}
                rows={1}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
              />
              
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleImageChange}
              />

              <button
                type="button"
                className={`flex btn btn-circle btn-sm sm:btn-md btn-ghost mb-0.5 ${imagePreview ? "text-emerald-500" : "text-zinc-400"}`}
                onClick={() => fileInputRef.current?.click()}
              >
                <Image size={20} />
              </button>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-between px-4 py-2 bg-base-200 w-full rounded-2xl h-[40px] sm:h-[48px]">
              <div className="flex items-center gap-3 text-red-500 animate-pulse font-bold">
                <Mic size={20} />
                <span className="font-mono text-lg">{formatDuration(recordingDuration)}</span>
              </div>
              <button type="button" onClick={cancelRecording} className="text-zinc-400 text-sm font-medium hover:text-zinc-200">
                Cancel
              </button>
            </div>
          )}
        </div>
        
        {showSendButton ? (
          <button
            type="submit"
            className="btn btn-circle btn-primary mb-1"
            disabled={(!text.trim() && !imagePreview && !recordedAudio) || isRecording}
          >
            <Send size={20} className="ml-1" />
          </button>
        ) : (
          <button
            type="button"
            className={`btn btn-circle mb-1 ${isRecording ? "btn-error animate-pulse" : "btn-primary"}`}
            onClick={isRecording ? stopRecording : startRecording}
          >
            {isRecording ? <Square size={20} /> : <Mic size={20} />}
          </button>
        )}
      </form>
    </div>
  );
};
export default MessageInput;