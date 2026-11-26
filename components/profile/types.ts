export interface User {
  username: string;
  uid: string;
  email: string;
  image: string;
}

export interface ProfileTabProps {
  user: User;
  updateProfile: (field: keyof User, value: string) => void;
  handleGoogleLogin: () => void;
  usernameError: string | null;
  setUsernameError: (error: string | null) => void;
}

export interface DataStorageTabProps {
  storageType: string;
  openResetDialog: () => void;
  isLoggedIn: boolean;
  onExport: () => void;
  onImport: (file: File, mode: "merge" | "replace") => Promise<void>;
  onDeleteCloudData: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

export interface ResetDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReset: () => void;
}
