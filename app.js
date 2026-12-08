
const camera = document.getElementById("camera");
const placeholder = document.getElementById("placeholder");
const cameraState = document.getElementById("cameraState");
const cameraMessage = document.getElementById("cameraMessage");
const assistantMessage = document.getElementById("assistantMessage");
const recordIndicator = document.getElementById("recordIndicator");
const gallery = document.getElementById("gallery");
const captureCount = document.getElementById("captureCount");

const startButton = document.getElementById("startCamera");
const photoButton = document.getElementById("capturePhoto");
const videoButton = document.getElementById("recordVideo");
const switchButton = document.getElementById("switchCamera");

let stream = null;
let facingMode = "environment";
let recorder = null;
let recordedChunks = [];
let recording = false;
let selectedMode = "photo";
let captures = [];

async function startCamera() {
  try {
    stopCamera();

    stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: {
        facingMode: facingMode,
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    });

    camera.srcObject = stream;
    camera.style.display = "block";
    placeholder.style.display = "none";

    await camera.play();

    cameraState.textContent = "CÂMERA ATIVA";
    cameraMessage.textContent = "Câmera pronta para capturar.";
    assistantMessage.textContent =
      "Câmera ativa. Escolha seu modo de captura.";

    startButton.textContent = "CÂMERA ATIVA ✓";

  } catch (error) {
    console.error(error);

    cameraState.textContent = "CÂMERA INDISPONÍVEL";
    cameraMessage.textContent =
      "Não foi possível acessar a câmera. Verifique as permissões.";

    assistantMessage.textContent =
      "Autorize o acesso à câmera e ao microfone nas configurações do navegador.";

    startButton.textContent = "TENTAR NOVAMENTE";
  }
}

function stopCamera() {
  if (recording && recorder) {
    recorder.stop();
  }

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  camera.srcObject = null;
  camera.style.display = "none";
  placeholder.style.display = "block";

  cameraState.textContent = "CÂMERA DESLIGADA";
}

function capturePhoto() {
  if (!stream || !camera.videoWidth) {
    cameraMessage.textContent = "Inicie a câmera primeiro.";
    return;
  }

  const canvas = document.createElement("canvas");

  canvas.width = camera.videoWidth;
  canvas.height = camera.videoHeight;

  const context = canvas.getContext("2d");
  context.drawImage(camera, 0, 0);

  canvas.toBlob(blob => {
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    addCapture(url, "FOTO", blob, "jpg");

    cameraMessage.textContent = "Fotografia capturada!";
  }, "image/jpeg", 0.95);
}

function startRecording() {
  if (!stream) {
    cameraMessage.textContent = "Inicie a câmera primeiro.";
    return;
  }

  if (!window.MediaRecorder) {
    cameraMessage.textContent =
      "Gravação não suportada neste navegador.";
    return;
  }

  const mimeTypes = [
    "video/mp4",
    "video/webm;codecs=vp8",
    "video/webm"
  ];

  const mimeType = mimeTypes.find(type =>
    MediaRecorder.isTypeSupported(type)
  );

  if (!mimeType) {
    cameraMessage.textContent =
      "Formato de gravação incompatível.";
    return;
  }

  try {
    recordedChunks = [];

    recorder = new MediaRecorder(stream, { mimeType });

    recorder.ondataavailable = event => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(recordedChunks, {
        type: mimeType
      });

      const extension = mimeType.includes("mp4") ? "mp4" : "webm";
      const url = URL.createObjectURL(blob);

      addCapture(url, "VÍDEO", blob, extension);

      recordedChunks = [];
      recording = false;

      recordIndicator.classList.remove("visible");
      videoButton.textContent = "▶";

      cameraMessage.textContent = "Vídeo finalizado!";
    };

    recorder.start();
    recording = true;

    recordIndicator.classList.add("visible");
    videoButton.textContent = "■";

    cameraMessage.textContent = "Gravando vídeo...";

  } catch (error) {
    console.error(error);
    cameraMessage.textContent = "Não foi possível iniciar a gravação.";
  }
}

function stopRecording() {
  if (recorder && recording && recorder.state !== "inactive") {
    recorder.stop();
  }
}

function addCapture(url, type, blob, extension) {
  const item = {
    url,
    type,
    blob,
    extension,
    date: new Date()
  };

  captures.unshift(item);

  const empty = gallery.querySelector(".empty-gallery");
  if (empty) empty.remove();

  const card = document.createElement("div");
  card.className = "capture-item";

  if (type === "FOTO") {
    const image = document.createElement("img");
    image.src = url;
    image.alt = "Fotografia capturada";
    card.appendChild(image);
  } else {
    const video = document.createElement("video");
    video.src = url;
    video.controls = true;
    video.playsInline = true;
    card.appendChild(video);
  }

  const download = document.createElement("a");
  download.href = url;
  download.download = `HUJ-${type}-${Date.now()}.${extension}`;
  download.textContent = "SALVAR";
  download.className = "save-capture";

  card.appendChild(download);
  gallery.prepend(card);

  captureCount.textContent =
    `${captures.length} arquivos`;
}

startButton.addEventListener("click", startCamera);

photoButton.addEventListener("click", capturePhoto);

videoButton.addEventListener("click", () => {
  if (recording) {
    stopRecording();
  } else {
    startRecording();
  }
});

switchButton.addEventListener("click", async () => {
  facingMode =
    facingMode === "environment" ? "user" : "environment";

  if (stream) {
    await startCamera();
  }
});

document.querySelectorAll(".mode").forEach(button => {
  button.addEventListener("click", () => {
    selectedMode = button.dataset.mode;

    document.querySelectorAll(".mode").forEach(mode => {
      mode.classList.remove("active");
    });

    button.classList.add("active");

    const messages = {
      photo: "Modo fotografia selecionado. Prepare seu enquadramento.",
      video: "Modo vídeo selecionado. Prepare sua gravação cinematográfica.",
      assistant: "Assistente selecionado. Em breve teremos análise inteligente offline."
    };

    assistantMessage.textContent = messages[selectedMode];
  });
});

const connectionStatus =
  document.getElementById("connectionStatus");

function updateConnection() {
  connectionStatus.textContent =
    navigator.onLine ? "● ONLINE" : "● OFFLINE";
}

window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);

updateConnection();
