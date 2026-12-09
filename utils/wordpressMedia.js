import { fetch } from "expo/fetch";
import { File } from "expo-file-system";

import { getFirebaseModules } from "../firebaseConfig";
import { POPWOOD_API_BASE_URL } from "./popwoodApi";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
]);
const ALLOWED_MEDIA_TYPES = new Set([
  ...ALLOWED_IMAGE_TYPES,
  ...ALLOWED_VIDEO_TYPES,
]);

const normalizedApiBaseUrl = POPWOOD_API_BASE_URL.replace(
  /\/+$/,
  ""
);
const mediaApiUrl = `${normalizedApiBaseUrl}/wp-json/popwood/v1/media`;

function ensureSecureMediaApi() {
  if (normalizedApiBaseUrl.startsWith("https://")) {
    return;
  }

  throw new Error(
    "Media uploads require a secure HTTPS WordPress API URL."
  );
}

async function getFirebaseIdToken(forceRefresh = false) {
  const { auth, authModule } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user) {
    throw new Error(
      "Please log in before uploading listing media."
    );
  }

  return authModule.getIdToken(user, forceRefresh);
}

function inferContentType(uri, requestedType, requestedMediaType) {
  const normalizedType = String(requestedType || "").toLowerCase();

  if (ALLOWED_MEDIA_TYPES.has(normalizedType)) {
    return normalizedType;
  }

  const cleanUri = String(uri || "")
    .split("?")[0]
    .toLowerCase();

  if (cleanUri.endsWith(".png")) {
    return "image/png";
  }

  if (cleanUri.endsWith(".webp")) {
    return "image/webp";
  }

  if (cleanUri.endsWith(".mov")) {
    return "video/quicktime";
  }

  if (cleanUri.endsWith(".webm")) {
    return "video/webm";
  }

  if (
    cleanUri.endsWith(".mp4") ||
    requestedMediaType === "video"
  ) {
    return "video/mp4";
  }

  return "image/jpeg";
}

function mediaSizeError(mediaType, maxBytes) {
  const maxMegabytes = Math.max(
    1,
    Math.floor(Number(maxBytes) / (1024 * 1024))
  );

  return mediaType === "video"
    ? `Choose a video smaller than ${maxMegabytes} MB.`
    : `Choose an image smaller than ${maxMegabytes} MB.`;
}

async function parseApiResponse(response) {
  const responseText = await response.text();
  let payload = null;

  try {
    payload = responseText ? JSON.parse(responseText) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 413) {
      throw new Error(
        "This file is larger than the WordPress server upload limit."
      );
    }

    throw new Error(
      payload?.message ||
        `WordPress media upload failed with ${response.status}.`
    );
  }

  if (!payload?.success || !payload?.data) {
    throw new Error(
      "WordPress returned an invalid media response."
    );
  }

  return payload.data;
}

async function uploadRequest(formData, forceRefresh = false) {
  const idToken = await getFirebaseIdToken(forceRefresh);
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    UPLOAD_TIMEOUT_MS
  );

  try {
    return await fetch(mediaApiUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: formData,
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error(
        "The media upload timed out. Check your connection and try again."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function createUploadFormData(
  file,
  folder,
  documentId,
  contentType
) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", String(folder || ""));
  formData.append("document_id", String(documentId || ""));
  formData.append("content_type", contentType);
  return formData;
}

export async function uploadListingMedia({
  uri,
  folder,
  documentId,
  contentType,
  mediaType,
}) {
  ensureSecureMediaApi();

  const file = new File(uri);

  if (!file.exists) {
    throw new Error(
      "The selected photo or video is no longer available."
    );
  }

  const resolvedContentType = inferContentType(
    uri,
    contentType || file.type,
    mediaType
  );
  const resolvedMediaType = ALLOWED_VIDEO_TYPES.has(
    resolvedContentType
  )
    ? "video"
    : "image";
  const maxBytes =
    resolvedMediaType === "video"
      ? MAX_VIDEO_BYTES
      : MAX_IMAGE_BYTES;

  if (
    typeof file.size === "number" &&
    file.size > maxBytes
  ) {
    throw new Error(
      mediaSizeError(resolvedMediaType, maxBytes)
    );
  }

  let response = await uploadRequest(
    createUploadFormData(
      file,
      folder,
      documentId,
      resolvedContentType
    )
  );

  if (response.status === 401) {
    response = await uploadRequest(
      createUploadFormData(
        file,
        folder,
        documentId,
        resolvedContentType
      ),
      true
    );
  }

  const uploaded = await parseApiResponse(response);

  if (
    !uploaded.attachment_id ||
    !uploaded.media_url ||
    uploaded.media_type !== resolvedMediaType
  ) {
    throw new Error(
      "WordPress media configuration does not match the selected file."
    );
  }

  const mediaPath = `wp-media:${uploaded.attachment_id}`;

  return {
    mediaUrl: uploaded.media_url,
    mediaPath,
    mediaType: resolvedMediaType,
    mediaContentType:
      uploaded.content_type || resolvedContentType,
    imageUrl:
      resolvedMediaType === "image"
        ? uploaded.media_url
        : "",
    imagePath:
      resolvedMediaType === "image" ? mediaPath : "",
  };
}

export const uploadListingImage = uploadListingMedia;

function attachmentIdFromMediaPath(mediaPath) {
  const match = /^wp-media:([1-9]\d*)$/.exec(
    String(mediaPath || "")
  );

  return match ? Number(match[1]) : null;
}

export async function deleteListingMedia(mediaPath) {
  ensureSecureMediaApi();

  const attachmentId = attachmentIdFromMediaPath(mediaPath);

  // Existing non-WordPress paths are left untouched during migration.
  if (!attachmentId) {
    return;
  }

  const idToken = await getFirebaseIdToken();
  const response = await fetch(
    `${mediaApiUrl}/${attachmentId}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
    }
  );

  if (response.status === 404) {
    return;
  }

  await parseApiResponse(response);
}

export const deleteListingImage = deleteListingMedia;

export {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  mediaApiUrl as WORDPRESS_MEDIA_API_URL,
};
