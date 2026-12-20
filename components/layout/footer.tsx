import { ContactIcons } from "@/components/ui/contact-icons";

/** Only the email and Instagram links, on the right. */
export const Footer = () => (
  <footer className="py-1.5">
    <div className="mx-auto flex max-w-6xl justify-end px-6">
      <ContactIcons location="footer" small />
    </div>
  </footer>
);
