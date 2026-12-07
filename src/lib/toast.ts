export type ToastType = "info" | "success" | "warning";

export interface ToastPayload {
  id: string;
  title?: string;
  message: string;
  type?: ToastType;
}

export function showToast(
  message: string,
  title?: string,
  type: ToastType = "info"
) {
  if (typeof window === "undefined") return;
  const payload: ToastPayload = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title,
    message,
    type,
  };
  window.dispatchEvent(
    new CustomEvent<ToastPayload>("optik-toast", { detail: payload })
  );
}
