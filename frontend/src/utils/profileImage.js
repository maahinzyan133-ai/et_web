export const DEFAULT_PROFILE_IMAGE = "/default_profile.svg";

export function getProfileImageUrl(imagePath) {
  if (typeof imagePath !== "string" || !imagePath.trim()) {
    return DEFAULT_PROFILE_IMAGE;
  }

  const value = imagePath.trim();
  if (/^(data:image\/|blob:|https?:\/\/)/i.test(value)) {
    return value;
  }

  const normalized = value.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.startsWith("uploads/")) {
    return `/api/${normalized}`;
  }
  if (normalized.startsWith("upoads/")) {
    return `/api/uploads/${normalized.slice("upoads/".length)}`;
  }
  if (normalized === "default_profile.png" || normalized === "default-profile.png") {
    return DEFAULT_PROFILE_IMAGE;
  }
  return `/${normalized}`;
}
