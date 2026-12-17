import type { Metadata } from "next";
import "./globals.css";
import "./dashboard/dashboard.css";
import "./identity.css";
import "./demo/demo.css";
import "./story.css";
export const metadata: Metadata = { title: "RecallDesk — Intelligence, remembered", description: "AI-powered customer support memory." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
