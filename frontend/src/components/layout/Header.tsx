"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Github, LogOut, Search, Settings, User as UserIcon } from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

export function Header() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Github className="h-5 w-5" />
            <span>CodeCollab</span>
          </Link>
        </div>

        <div className="hidden w-full max-w-md items-center gap-2 md:flex">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Search repositories..." />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && user ? (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="outline" className="gap-2">
                  <UserIcon className="h-4 w-4" />
                  <span className="max-w-[140px] truncate">{user.username}</span>
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 min-w-[220px] rounded-md border border-slate-200 bg-white p-1 shadow-md"
                >
                  <DropdownMenu.Item
                    className="cursor-pointer rounded-sm px-3 py-2 text-sm outline-none hover:bg-slate-100"
                    onSelect={() => router.push(`/${user.username}`)}
                  >
                    Profile
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className="cursor-pointer rounded-sm px-3 py-2 text-sm outline-none hover:bg-slate-100"
                    onSelect={() => router.push("/settings")}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      Settings
                    </span>
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="my-1 h-px bg-slate-200" />
                  <DropdownMenu.Item
                    className="cursor-pointer rounded-sm px-3 py-2 text-sm outline-none hover:bg-slate-100"
                    onSelect={() => void logout()}
                  >
                    <span className="inline-flex items-center gap-2">
                      <LogOut className="h-4 w-4" />
                      Logout
                    </span>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost">Login</Button>
              </Link>
              <Link href="/register">
                <Button>Register</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
