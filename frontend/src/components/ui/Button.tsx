import type { ButtonHTMLAttributes } from "react";
import styles from "./Button.module.css";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
}

export function Button({ variant = "secondary", size = "md", className, ...rest }: ButtonProps) {
  const cls = [styles.btn, styles[variant], styles[size], className ?? ""].join(" ").trim();
  return <button className={cls} {...rest} />;
}
