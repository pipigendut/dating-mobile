/** Composer state for a chat: the draft with its typing indicator, photo attachments and GIFs. */
import { useRef, useState } from 'react';
import { Gif } from '../../../services/api/gif/types';
import { useWebSocket } from '../../../shared/hooks/useWebSocket';
import { showAlert } from '../../../shared/alert/showAlert';
import { pickChatPhoto, uploadChatPhoto } from '../chatPhoto';
import { withErrorCode } from '../../../lib/apiError';

type Socket = ReturnType<typeof useWebSocket>;

export function useChatComposer(
  conversationId: string,
  sendMessage: Socket['sendMessage'],
  sendTyping: Socket['sendTyping']
) {
  const [inputText, setInputText] = useState('');
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [isAttaching, setIsAttaching] = useState(false);
  const isTypingRef = useRef(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Pick a photo, upload it through the media flow, then send a message that
  // references the uploaded media.
  const handleAttach = async () => {
    if (isAttaching) return;
    try {
      const asset = await pickChatPhoto();
      if (!asset) return;
      setIsAttaching(true);
      const mediaId = await uploadChatPhoto(asset);
      sendMessage(conversationId, '', 'image', {}, mediaId);
    } catch (err: any) {
      console.error('[Chat] Attachment failed:', err);
      showAlert('Upload failed', withErrorCode(err?.response?.data?.errors || err?.message || 'Could not send the attachment.', err));
    } finally {
      setIsAttaching(false);
    }
  };

  const handleSend = () => {
    if (inputText.trim()) {
      // Kept in the box when the socket is down, to send again.
      if (!sendMessage(conversationId, inputText.trim())) return;
      setInputText('');

      if (isTypingRef.current) {
        isTypingRef.current = false;
        if (typingTimerRef.current) {
          clearTimeout(typingTimerRef.current);
        }
        sendTyping(conversationId, 'idle');
      }
    }
  };

  const handleInputChange = (text: string) => {
    setInputText(text);

    if (text.length > 0) {
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        sendTyping(conversationId, 'typing');
      }

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      typingTimerRef.current = setTimeout(() => {
        isTypingRef.current = false;
        sendTyping(conversationId, 'idle');
      }, 2000);
    } else {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        if (typingTimerRef.current) {
          clearTimeout(typingTimerRef.current);
        }
        sendTyping(conversationId, 'idle');
      }
    }
  };

  const handleToggleGifs = () => {
    setShowGifPicker(!showGifPicker);
  };

  const handleGifSelect = (gif: Gif) => {
    sendMessage(conversationId, gif.url, 'gif');
    setShowGifPicker(false);
  };

  return {
    inputText,
    isAttaching,
    showGifPicker,
    setShowGifPicker,
    typingTimerRef,
    handleAttach,
    handleSend,
    handleInputChange,
    handleToggleGifs,
    handleGifSelect,
  };
}
