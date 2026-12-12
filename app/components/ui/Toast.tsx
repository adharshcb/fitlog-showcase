"use client";

interface ToastProps {
  msg: string;
  type: "success" | "error";
  show: boolean;
}

export default function Toast({ msg, type, show }: ToastProps) {
  return (
    <div className={`toast ${type} ${show ? "show" : ""}`}>
      {msg}
    </div>
  );
}
