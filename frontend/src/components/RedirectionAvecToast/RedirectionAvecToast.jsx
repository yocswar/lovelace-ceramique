import { useEffect } from "react";
import { useToast } from "../ToastProvider/ToastProvider";
import { Navigate } from "react-router-dom";

export default function RedirectionAvecToast({ to, type = "error", message }) {
  const { showToast } = useToast();

  useEffect(() => {
    showToast(type, message);
  }, [showToast, type, message]);

  return <Navigate to={to} replace />;
}