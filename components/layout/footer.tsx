"use client";

import { usePathname } from "next/navigation";
import { ContactIcons } from "@/components/ui/contact-icons";

/**
 * Only the email and Instagram links, on the right. Not on the home page,
 * which ends on Contacto and has the icons in its corner.
 */
export const Footer = () => {
  if (usePathname() === "/") return null;
  return (
    <footer className="py-1.5">
      <div className="mx-auto flex max-w-6xl justify-end px-6">
        <ContactIcons location="footer" small />
      </div>
    </footer>
  );
};
