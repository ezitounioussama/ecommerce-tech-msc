import { NavbarWrapper } from "@/components/store/navbar-wrapper";
import { Footer } from "@/components/store/footer";
import { ChatButton } from "@/components/store/chatbot/chat-button";
import { ChatDrawer } from "@/components/store/chatbot/chat-drawer";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <NavbarWrapper />
      {children}
      <Footer />
      <ChatButton />
      <ChatDrawer />
    </>
  );
}
