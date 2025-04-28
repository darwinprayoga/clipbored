"use client"

import type React from "react"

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
import { usePersistedState } from "@/hooks/use-persisted-state"

interface PersistedDrawerProps {
  id: string
  title: string
  description: string
  triggerText: string
  children?: React.ReactNode
}

export function PersistedDrawer({ id, title, description, triggerText, children }: PersistedDrawerProps) {
  // Use our custom hook to persist the drawer's open state
  const [open, setOpen] = usePersistedState<boolean>(`drawer-${id}-open`, false)

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button variant="outline">{triggerText}</Button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-md">
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>

          <div className="p-4 pb-0">{children}</div>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button>Close</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
