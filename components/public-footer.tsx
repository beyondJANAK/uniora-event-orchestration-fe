"use client";

import Link from "next/link";
import Icon from "./icon";
import Logo from "./logo";
import { useAuth } from "@/lib/auth-context";

export default function PublicFooter() {
  const { user } = useAuth();
  const isCustomer = user?.userType === "CUSTOMER";

  return (
    <footer className="public-footer">
      <div className="public-footer__inner">
        <div>
          <div className="public-footer__brand">
            <span className="public-navbar__logo-icon"><Logo /></span>
            Uniora
          </div>
          <p className="public-footer__tagline">
            Discover and organize events that bring people together — concerts, conferences,
            workshops, and everything in between.
          </p>
          <div className="public-footer__social">
            <a href="#" aria-label="Facebook"><Icon name="facebook" size={16} /></a>
            <a href="#" aria-label="Twitter"><Icon name="twitter" size={16} /></a>
            <a href="#" aria-label="Instagram"><Icon name="instagram" size={16} /></a>
          </div>
        </div>

        <div>
          <p className="public-footer__heading">Company</p>
          <div className="public-footer__links">
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>

        <div>
          <p className="public-footer__heading">Legal</p>
          <div className="public-footer__links">
            <Link href="/terms">Terms and Conditions</Link>
            <Link href="/privacy">Privacy Policy</Link>
          </div>
        </div>

        <div>
          <p className="public-footer__heading">Get Started</p>
          <div className="public-footer__links">
            <Link href="/events">Browse Events</Link>
            <Link href="/organizer/register">Become an Organizer</Link>
            <Link href="/staff/login">Login as Staff</Link>
            {isCustomer && (
              <Link href="/my-bookings">My Bookings</Link>
            )}
          </div>
        </div>
      </div>

      <div className="public-footer__bottom">
        © {new Date().getFullYear()} Uniora. All rights reserved.
      </div>
    </footer>
  );
}
