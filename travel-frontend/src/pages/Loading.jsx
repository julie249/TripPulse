import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function Loading() {
  const navigate = useNavigate();
  const { state } = useLocation();

  useEffect(() => {
    if (!state) {
      navigate("/plan", { replace: true });
      return;
    }
    navigate("/result", { state, replace: true });
  }, [navigate, state]);

  return null;
}
