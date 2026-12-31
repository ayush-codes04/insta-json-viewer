
let orignalFileName = 'chat';

// Safe decoder for Meta's UTF-8 / Mojibake string encoding
function decodeMetaText(str) {
  if (!str) return '';
  try {
    return decodeURIComponent(escape(str));
  } catch (e) {
    return str;
  }
}

// Path resolver for photos, doodles, stickers, audio, video, etc.
function resolveMediaPath(uri) {
  if (!uri || typeof uri !== 'string') return '';
  const fileName = uri.split('/').pop();
  if (!fileName) return '';

  //path for the doodles and the group icons in insta json export
  //you can set as you see fit since it is normally outside the chat folders I used "../"
  if (uri.includes('messages/photos/')) {
    return `\../photos/${fileName}`;
  }
  if (uri.includes('/photos/')) return `photos/${fileName}`;
  if (uri.includes('/audio/')) return `audio/${fileName}`;
  if (uri.includes('/videos/')) return `videos/${fileName}`;
  if (uri.includes('/gifs/')) return `gifs/${fileName}`;

  return fileName;
}

document.getElementById('json-file').addEventListener('change', function(event) {
  const file = event.target.files[0];
  const status = document.getElementById('status');
  const chatContainer = document.getElementById('chat-container');
  const title = document.getElementById('chat-title');
  const avatar = document.getElementById('group-avatar');

  if (!file) return;
  
  //To get the original file name for later use in saving
  orignalFileName = file.name.replace(/\.json$/i, '');

  status.innerText = 'Loading and rendering messages...';
  chatContainer.innerHTML = '';

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      status.innerText = '';

      if (data.title) title.innerText = decodeMetaText(data.title);

      //loads the avatar in html file
      if (data.image && data.image.uri) {
        avatar.src = resolveMediaPath(data.image.uri);
        avatar.style.display = 'inline-block';
      } else {
        avatar.style.display = 'none';
      }

      const messages = data.messages || [];
      //Chooses the sender from the participants list on top, change the index in group chat if needed
      const primaryUser = data.participants?.[1]?.name || '';

      let lastDateStr = '';

      // Render messages chronologically
      messages.slice().reverse().forEach(msg => {
        const isSender = msg.sender_name === primaryUser;
        
        // Checks if date has changed and add a clean date divider div
        if (msg.timestamp_ms) {
          const msgDate = new Date(msg.timestamp_ms).toLocaleDateString([], { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
          });
          if (msgDate !== lastDateStr) {
            lastDateStr = msgDate;
            const divider = document.createElement('div');
            divider.className = 'date-divider';
            divider.innerHTML = `<span>${msgDate}</span>`;
            chatContainer.appendChild(divider);
          }
        }

        const wrapper = document.createElement('div');
        wrapper.className = `msg-wrapper ${isSender ? 'sent' : 'received'}`;

        const bubble = document.createElement('div');
        bubble.className = `msg-bubble ${isSender ? 'msg-sent' : 'msg-received'}`;

        const senderName = decodeMetaText(msg.sender_name || 'User');

        //Changes the "\n" in json to "<br>" to change the line to appear the chat as it is. 
        let textContent = decodeMetaText(msg.content || '').replace(/\n/g, '<br>');

        //Adds a call duration in the call ended message 
        if (msg.call_duration !== undefined && msg.call_duration > 0){
          const hrs = Math.floor(msg.call_duration / 3600);
          const mins = Math.floor((msg.call_duration % 3600)/ 60);
          const secs = msg.call_duration % 60;

          let timeParts = [];
          if (hrs > 0) timeParts.push(`${hrs}hrs`);
          if (mins > 0 || hrs > 0) timeParts.push(`${mins}mins`);
          timeParts.push(`${secs}sec`);
          textContent += `<br> (Call Duration ${timeParts.join(' ')})`;
        }

        let mediaHtml = '';

        //Adds the Photos path in file 
        if (msg.photos) {
          msg.photos.forEach(photo => {
            const src = resolveMediaPath(photo.uri);
            mediaHtml += `<a target="_blank" href="${src}"><img src="${src}" class="chat-media" alt="Photo"></a>`;
          });
        }

        //Adds the GIFs path in file 
        if (msg.gifs) {
          msg.gifs.forEach(gif => {
            const src = resolveMediaPath(gif.uri);
            mediaHtml += `<a target="_blank" href="${src}"><img src="${src}" class="chat-media" alt="GIF"></a>`;
          });
        }

        //Adds the Videos path in file
        if (msg.videos) {
          msg.videos.forEach(video => {
            const src = resolveMediaPath(video.uri);
            mediaHtml += `<video src="${src}" controls class="chat-media"><a target="_blank" href="${src}"><div>Click for video:</div></a></video>`;
          });
        }

        //Adds the Voice Notes path in file
        if (msg.audio_files) {
          msg.audio_files.forEach(audio => {
            const src = resolveMediaPath(audio.uri);
            mediaHtml += `<audio src="${src}" controls style="margin-top:6px; max-width:100%;"><a target="_blank" href="${src}">Click for audio</a></audio>`;
          });
        }

        //Adds the Shared Instagram Reel/Post Link in the message as a direct url to the post/reel
        if (msg.share && msg.share.link) {
          const shareLink = msg.share.link;
          const shareText = decodeMetaText(msg.share.share_text || '');
          mediaHtml += `
            <div class="share-card">
              <a href="${shareLink}" target="_blank"><u>${shareLink}</u></a>
              ${shareText ? `<div class="share-text">${shareText}</div>` : ''}
            </div>
          `;
        }

        // Render Reactions on bottom-right of bubble
        let reactionsHtml = '';
        const allReactions = [];
        let doodleReactionHtml = '';

        if (Array.isArray(msg.reactions) && msg.reactions.length > 0) {
          msg.reactions.forEach(r => {
            if (!r) return;

            // Safely extract sticker_reaction without throwing errors if undefined
            const stickerObj = r['sticker_reaction'];
            const stickerUri = (stickerObj && typeof stickerObj === 'object') ? stickerObj['uri'] : null;

            //Adds the path of the doodles as the reaction at the bottom of the message
            if (typeof stickerUri === 'string' && stickerUri.trim() !== '') {
              const imgPath = resolveMediaPath(stickerUri);
              doodleReactionHtml += `<a target="_blank" href="${imgPath}"><img src="${imgPath}" class="reaction-img" alt="doodle reaction"></a>`;
            }
            //Adds a emoji reaction at the bottom of the message 
            else if (r['reaction'] && typeof r['reaction'] === 'string' && r['reaction'].trim() !== '') {
              const emojiText = decodeMetaText(r['reaction']);
              if (emojiText) {
                allReactions.push(`<span>${emojiText}</span>`);
              }
            }
          });
        }

        //Adds all reactions to the HTML div
        if (allReactions.length > 0) {
          reactionsHtml = `<div class="reactions-container">${allReactions.join(' ')}</div>`;
        }

        //Adds the time stamp to the messages 
        let formattedTime = msg.timestamp_ms ? new Date(msg.timestamp_ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

        //Adds all content to the files as separate divs in a bubble
        bubble.innerHTML = `
          <div class="msg-sender">${senderName}</div>
          <div>${textContent}</div>
          ${mediaHtml}
          ${doodleReactionHtml}
          <div class="msg-time">${formattedTime}</div>
        `;

        //Adds the reactions to the bubble div
        wrapper.appendChild(bubble);
        if (reactionsHtml) {
          wrapper.innerHTML += reactionsHtml;
        }

        chatContainer.appendChild(wrapper);
      });

      document.getElementById('save-btn').style.display = 'block';

      //shows the error if there is any
    } catch (err) {
      status.innerHTML = `<span style="color:#ed4956;">Error reading JSON file. Make sure it is a valid Instagram JSON file.</span>`;
    }
  };

  reader.readAsText(file);
});

//Format of the saved file
function saveFormattedChat() {
  const chatContent = document.getElementById('chat-container').innerHTML;
  const title = document.getElementById('chat-title').innerText;
  const avatar = document.getElementById('group-avatar');
  //Adds the group icon to the file on the top
  const avatarHtml = avatar.style.display !== 'none' ? `<a target="_blank" href="${avatar.src}"><img src="${avatar.src}" class="group-icon"></a>` : '';

  const htmlOutput = `<!DOCTYPE html>
  <html>
  <head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="ie=edge">
  <title>${title}</title>
  <style>
    :root {
      --bg-color: #000000;
      --container-bg: #121212;
      --border-color: #262626;
      --text-color: #ffffff;
      --subtext-color: #fff5c0;
      --received-bg: #262626;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg-color: #fafafa;
        --container-bg: #ffffff;
        --border-color: #dbdbdb;
        --text-color: #000000;
        --subtext-color: #1c1917;
        --received-bg: #efefef;
      }
    }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; 
      background: var(--bg-color); 
      color: var(--text-color); 
      margin: 0; 
      padding-top: 20px; 
      padding-bottom:20px; 
      display: flex; 
      justify-content: center; 
    }
    .container { 
      width: 100%; max-width: 700px; 
      background: var(--container-bg);
      border: 1px solid var(--border-color);
      border-radius: 12px; 
      padding: 20px; 
      display: flex; 
      flex-direction: column; 
      gap: 14px; 
    }
    h2 {
      font-size: 18px; 
      margin: 0 0 15px 0; 
      text-align: center; 
      border-bottom: 1px solid var(--border-color); 
      padding-bottom: 10px; 
      display: flex; 
      align-items: center; 
      justify-content: center; 
      gap: 10px; 
    }
    .group-icon { 
      width: 42px; 
      height: 42px; 
      border-radius: 50%; 
      object-fit: cover; 
    }
    .date-divider{
      text-align: center;
      margin: 18px 0 10px 0;
    }
    .date-divider span{
      background: var(--border-color);
      color: var(--text-color);
      font-size: 11px; 
      font-weight: 600;
      padding: 4px 12px;
      border-radius: 12px;
      opacity: 0.85;
    }
    .msg-wrapper {
      display: flex;
      flex-direction: column;
      position: relative;
      max-width: 75%;
    }
    .msg-wrapper.sent {
      align-self: flex-end;
    }
    .msg-wrapper.received {
      align-self: flex-start;
    }
    .msg-bubble { 
      width: 100%;
      padding: 10px 14px; 
      border-radius: 18px; 
      font-size: 14px; 
      line-height: 1.4; 
      word-break: break-word; 
      position: relative;
    }
    .msg-received { 
      background: #3797f0; 
      color: #fff; 
      border-bottom-left-radius: 4px; 
    }
    .msg-sent { 
      background: var(--received-bg); 
      color: var(--text-color); 
      border-bottom-right-radius: 4px; 
    }
    .msg-sender {
      font-size: 13px; 
      color: var(--subtext-color); 
      margin-bottom: 3px; 
      font-weight: 600; 
    }
    .msg-time { 
      font-size: 10px; 
      opacity: 0.6; 
      margin-top: 4px; 
      text-align: right; 
    }
    .chat-media { 
      max-width: 100%; 
      border-radius: 10px; 
      margin-top: 6px; 
      display: block; 
    }
    .reactions-container {
      display: flex;
      align-items: center;
      gap: 4px;
      position: absolute;
      bottom: -10px;
      right: 8px;
      background: var(--container-bg);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 2px 6px;
      font-size: 12px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.3);
      z-index: 2;
    }
    .reaction-img {
      max-width: 300px;
      max-height: 88%;
      object-fit: contain;
      border-radius: 3px;
      display: inline-block;
      vertical-align: middle;
    }
    .share-card {
      margin-top: 6px;
      padding: 8px;
      background: rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      border-left: 3px solid #0095f6;
      font-size: 12px;
    }
    .share-card a {
      color: var(--subtext-color);
      text-decoration: none;
      word-break: break-all;
      font-weight: bold;
    }
    .share-text {
      margin-top: 4px;
      opacity: 0.9;
      font-style: italic;
    }
  </style>
  </head>
  <body>
  <div class="container">
    <h2>${avatarHtml} <span>${title}</span></h2>
    ${chatContent}
  </div>
  </body>
  </html>`;

  //Strips device/URI schemes (file:, content:, blob:, etc.) from media paths in exported HTML 
  const cleanedHtmlOutput = htmlOutput.replace(/(file|content|blob|ph|assets-library):[/\\]+(?:[a-z]:[/\\]+)?/gi, '../');
  const blob = new Blob([cleanedHtmlOutput], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  //Sets the name of the file as the original file
  a.download = `${orignalFileName}.html`;
  a.click();
}