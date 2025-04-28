"use client"

import { useState, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ChromeIcon as Google, LogOut } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"

interface User {
  name: string
  email: string
  image: string
  isLoggedIn: boolean
}

export function ProfileDrawer() {
  const [user, setUser] = useState<User>({
    name: "",
    email: "",
    image: "",
    isLoggedIn: false,
  })

  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  const { t } = useLanguage()

  useEffect(() => {
    const savedUser = localStorage.getItem("userProfile")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }

    const savedDrawerState = localStorage.getItem("profileDrawerOpen")
    if (savedDrawerState) {
      setIsDrawerOpen(savedDrawerState === "true")
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("userProfile", JSON.stringify(user))
  }, [user])

  useEffect(() => {
    localStorage.setItem("profileDrawerOpen", isDrawerOpen.toString())
  }, [isDrawerOpen])

  const handleDrawerOpenChange = (open: boolean) => {
    setIsDrawerOpen(open)
    localStorage.setItem("profileDrawerOpen", open.toString())
  }

  const handleGoogleLogin = () => {
    // Simulate Google login
    setUser({
      name: "John Doe",
      email: "john.doe@example.com",
      image: "",
      isLoggedIn: true,
    })
  }

  const handleLogout = () => {
    setUser({
      name: "",
      email: "",
      image: "",
      isLoggedIn: false,
    })
    setIsDrawerOpen(false)
  }

  const updateProfile = (field: keyof User, value: string) => {
    setUser((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  return (
    <Drawer open={isDrawerOpen} onOpenChange={handleDrawerOpenChange}>
      <DrawerTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full">
          {user.isLoggedIn ? (
            <Avatar>
              <AvatarImage src={user.image || ""} />
              <AvatarFallback className="bg-primary text-white">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
          ) : (
            <Avatar>
              <AvatarFallback className="bg-muted text-muted-foreground">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-user"
                >
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </AvatarFallback>
            </Avatar>
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>{user.isLoggedIn ? t("yourProfile") : t("signIn")}</DrawerTitle>
            <DrawerDescription>{user.isLoggedIn ? t("updateProfile") : t("signInDesc")}</DrawerDescription>
          </DrawerHeader>

          {user.isLoggedIn ? (
            <div className="p-4 pb-0">
              <div className="flex justify-center mb-6">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={user.image || ""} />
                  <AvatarFallback className="text-2xl bg-primary text-white">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
              </div>

              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">{t("name")}</Label>
                  <Input
                    id="name"
                    value={user.name}
                    onChange={(e) => updateProfile("name", e.target.value)}
                    placeholder={t("yourName")}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">{t("email")}</Label>
                  <Input
                    id="email"
                    value={user.email}
                    onChange={(e) => updateProfile("email", e.target.value)}
                    placeholder={t("yourEmail")}
                    type="email"
                    disabled
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 flex flex-col items-center">
              <Button onClick={handleGoogleLogin} className="w-full mb-4">
                <Google className="mr-2 h-4 w-4" />
                {t("continueWith")}
              </Button>
              <p className="text-sm text-muted-foreground text-center mt-4">{t("termsDesc")}</p>
            </div>
          )}

          <DrawerFooter>
            {user.isLoggedIn ? (
              <>
                <Button type="submit">{t("saveChanges")}</Button>
                <Button variant="outline" onClick={handleLogout} className="gap-2">
                  <LogOut className="h-4 w-4" />
                  {t("signOut")}
                </Button>
              </>
            ) : (
              <DrawerClose asChild>
                <Button variant="outline">{t("cancel")}</Button>
              </DrawerClose>
            )}
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
