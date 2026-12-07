export interface ProfileImageModerationResult {
  allowed: boolean;
  message?: string;
}

interface Prediction {
  className: string;
  probability: number;
}

interface Classifier {
  classify: (image: HTMLImageElement) => Promise<Prediction[]>;
}

declare global {
  interface Window {
    ProfileImageModeration: {
      check: (file: File) => Promise<ProfileImageModerationResult>;
    };
  }
}

let modelPromise: Promise<Classifier> | undefined;

function getModel(): Promise<Classifier> {
  if (!modelPromise) {
    modelPromise = Promise.all([
      import("@tensorflow/tfjs"),
      import("nsfwjs/core"),
      import("nsfwjs/models/mobilenet_v2")
    ]).then(([tf, nsfwjs, mobileNet]) => {
      tf.enableProdMode();
      return nsfwjs.load("MobileNetV2", { modelDefinitions: [mobileNet.MobileNetV2Model] });
    }).catch((error: unknown) => {
      modelPromise = undefined;
      throw error;
    });
  }

  return modelPromise;
}

async function checkProfileImage(file: File): Promise<ProfileImageModerationResult> {
  const imageUrl = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = imageUrl;
    await image.decode();

    const predictions = await (await getModel()).classify(image);
    const scores = new Map(predictions.map(({ className, probability }) => [className, probability]));

    if ((scores.get("Porn") || 0) >= 0.5 || (scores.get("Hentai") || 0) >= 0.5) {
      return {
        allowed: false,
        message: "Foto não permitida: nudez ou conteúdo pornográfico detectado."
      };
    }

    if ((scores.get("Sexy") || 0) >= 0.8) {
      return {
        allowed: false,
        message: "Foto não permitida: conteúdo sexualmente explícito detectado."
      };
    }

    return { allowed: true };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

window.ProfileImageModeration = { check: checkProfileImage };
