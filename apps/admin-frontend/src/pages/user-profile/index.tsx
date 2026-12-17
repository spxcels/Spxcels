import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Mail,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import {
  deleteAdminAvatar,
  isValidAdminEmail,
  updateProfile,
  uploadAdminAvatar,
  type AdminUser,
  type UpdateProfileInput,
} from "@/api/auth";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageContainer,
  PageHeader,
  Skeleton,
} from "@/components/ui";
import AvatarEditorModal from "./components/AvatarEditorModal";
import {
  AVATAR_ACCEPT,
  validateAvatarFile,
} from "./avatar-file";

const MAX_NAME_LENGTH = 100;

type ProfileAccount = {
  id: number;
  email: string;
  name: string;
  avatar: string | null;
};

type AvatarDraft = {
  file: File;
  url: string;
};

function splitFullName(
  fullName: string | null | undefined,
) {
  const parts = (fullName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

function combineName(
  firstName: string,
  lastName: string,
) {
  return [firstName.trim(), lastName.trim()]
    .filter(Boolean)
    .join(" ");
}

function initials(
  name: string | undefined,
  email: string | undefined,
) {
  const source = name?.trim() || email || "A";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getErrorStatus(
  error: unknown,
): number | undefined {
  if (
    typeof error !== "object" ||
    error === null ||
    !("response" in error)
  ) {
    return undefined;
  }

  const response = (
    error as {
      response?: {
        status?: unknown;
      };
    }
  ).response;

  return typeof response?.status === "number"
    ? response.status
    : undefined;
}

function ProfilePageSkeleton() {
  return (
    <PageContainer size="lg">
      <PageHeader
        eyebrow="Account"
        title="User Profile"
        description="Manage your administrator account details."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
        <Card className="h-full">
          <div
            role="status"
            aria-label="Loading account details"
            className="flex flex-col items-center gap-4 py-6"
          >
            <Skeleton className="h-24 w-24 rounded-full" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-12 w-full" />
          </div>
        </Card>

        <Card className="h-full">
          <div
            role="status"
            aria-label="Loading personal information"
            className="space-y-5 py-2"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-10 w-40" />
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}

function ProfileAvatar({
  src,
  name,
  email,
  uploading,
  progress,
}: {
  src: string | null;
  name: string;
  email: string;
  uploading: boolean;
  progress: number;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative h-24 w-24 shrink-0">
      {src && !failed ? (
        <img
          src={src}
          alt={`${name} profile picture`}
          onError={() => setFailed(true)}
          className="h-full w-full rounded-full object-cover ring-4 ring-brand-50"
        />
      ) : (
        <div
          role="img"
          aria-label={`${name} avatar`}
          className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-2xl font-semibold tracking-tight text-white shadow-lg shadow-brand-600/20 ring-4 ring-brand-50"
        >
          {initials(name, email)}
        </div>
      )}

      {uploading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-slate-950/55 text-white">
          <span className="text-sm font-semibold">
            {Math.min(100, Math.max(progress, 0))}%
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.12em]">
            Uploading
          </span>
        </div>
      )}
    </div>
  );
}

function UserProfileContent({
  account,
}: {
  account: ProfileAccount;
}) {
  const formId = useId();
  const { refreshUser } = useAuth();

  const initialName = splitFullName(account.name);

  const [firstName, setFirstName] = useState(
    initialName.firstName,
  );
  const [lastName, setLastName] = useState(
    initialName.lastName,
  );
  const [email, setEmail] = useState(account.email);
  const [currentPassword, setCurrentPassword] =
    useState("");
  const [
    showCurrentPassword,
    setShowCurrentPassword,
  ] = useState(false);

  const [savedName, setSavedName] = useState(() =>
    combineName(
      initialName.firstName,
      initialName.lastName,
    ),
  );
  const [savedEmail, setSavedEmail] = useState(
    account.email.trim(),
  );

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] =
    useState("");
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  const avatarInputRef =
    useRef<HTMLInputElement>(null);
  const avatarObjectUrlRef = useRef<string | null>(
    null,
  );
  const [avatarDraft, setAvatarDraft] =
    useState<AvatarDraft | null>(null);
  const [avatarEditorError, setAvatarEditorError] =
    useState("");
  const [avatarError, setAvatarError] = useState("");
  const [avatarOverride, setAvatarOverride] = useState<
    string | null | undefined
  >(undefined);
  const [avatarUploadProgress, setAvatarUploadProgress] =
    useState(0);
  const [avatarUploading, setAvatarUploading] =
    useState(false);
  const [avatarRemoving, setAvatarRemoving] =
    useState(false);
  const [removeAvatarOpen, setRemoveAvatarOpen] =
    useState(false);

  const displayName =
    savedName || account.name.trim() || "Administrator";
  const displayEmail = savedEmail || account.email;

  const displayAvatar =
    avatarOverride !== undefined
      ? avatarOverride
      : account.avatar;
  const avatarBusy = avatarUploading || avatarRemoving;

  useEffect(() => {
    return () => {
      if (avatarObjectUrlRef.current) {
        URL.revokeObjectURL(
          avatarObjectUrlRef.current,
        );
        avatarObjectUrlRef.current = null;
      }
    };
  }, []);

  const combinedName = combineName(
    firstName,
    lastName,
  );
  const trimmedEmail = email.trim();

  const nameChanged = combinedName !== savedName;
  const emailChanged = trimmedEmail !== savedEmail;
  const isDirty = nameChanged || emailChanged;

  const clearFeedback = () => {
    setFormError("");
    setStatus("");
  };

  const applySavedProfile = (profile: AdminUser) => {
    const parts = splitFullName(profile.name);

    setFirstName(parts.firstName);
    setLastName(parts.lastName);
    setSavedName(
      combineName(parts.firstName, parts.lastName),
    );

    setEmail(profile.email);
    setSavedEmail(profile.email.trim());

    setCurrentPassword("");
    setShowCurrentPassword(false);
    setEmailError("");
    setPasswordError("");
    setFormError("");
  };

  const handleCancel = () => {
    if (saving) {
      return;
    }

    const parts = splitFullName(savedName);

    setFirstName(parts.firstName);
    setLastName(parts.lastName);
    setEmail(savedEmail);
    setCurrentPassword("");
    setShowCurrentPassword(false);
    setEmailError("");
    setPasswordError("");
    setFormError("");
    setStatus("");
  };

  const clearAvatarDraft = () => {
    if (avatarObjectUrlRef.current) {
      URL.revokeObjectURL(
        avatarObjectUrlRef.current,
      );
      avatarObjectUrlRef.current = null;
    }

    setAvatarDraft(null);
  };

  const createAvatarDraft = (file: File) => {
    if (avatarObjectUrlRef.current) {
      URL.revokeObjectURL(
        avatarObjectUrlRef.current,
      );
    }

    const url = URL.createObjectURL(file);

    avatarObjectUrlRef.current = url;
    setAvatarDraft({ file, url });
  };

  const openAvatarPicker = () => {
    if (avatarBusy) {
      return;
    }

    setAvatarError("");
    avatarInputRef.current?.click();
  };

  const closeAvatarEditor = () => {
    if (avatarUploading) {
      return;
    }

    clearAvatarDraft();
    setAvatarEditorError("");
    setAvatarUploadProgress(0);

    if (avatarInputRef.current) {
      avatarInputRef.current.value = "";
    }
  };

  const handleAvatarSelect = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || avatarBusy) {
      return;
    }

    const validationError = validateAvatarFile(file);

    if (validationError) {
      setAvatarError(validationError);
      toast.error(validationError);
      return;
    }

    setAvatarError("");
    setAvatarEditorError("");
    setAvatarUploadProgress(0);
    createAvatarDraft(file);
  };

  const handleAvatarUpload = async (
    adjustedFile: File,
  ) => {
    if (!avatarDraft || avatarBusy) {
      return;
    }

    setAvatarUploading(true);
    setAvatarEditorError("");
    setAvatarUploadProgress(0);

    try {
      const updated = await uploadAdminAvatar(
        adjustedFile,
        setAvatarUploadProgress,
      );

      setAvatarOverride(updated.avatarUrl);
      setAvatarUploadProgress(0);
      toast.success("Profile photo updated.");

      try {
        await refreshUser();
      } catch {
        toast.warning(
          "Profile photo updated, but the signed-in account could not be refreshed.",
        );
      }

      clearAvatarDraft();
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Unable to upload your profile photo.",
      );

      setAvatarEditorError(message);
      toast.error(message);
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleAvatarRemove = async () => {
    if (avatarBusy) {
      return;
    }

    setAvatarRemoving(true);
    setAvatarError("");

    try {
      const updated = await deleteAdminAvatar();

      setAvatarOverride(updated.avatarUrl);
      setRemoveAvatarOpen(false);
      setAvatarUploadProgress(0);
      toast.success("Profile photo removed.");

      try {
        await refreshUser();
      } catch {
        toast.warning(
          "Profile photo removed, but the signed-in account could not be refreshed.",
        );
      }
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Unable to remove your profile photo.",
      );

      setAvatarError(message);
      toast.error(message);
    } finally {
      setAvatarRemoving(false);
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (saving) {
      return;
    }

    setFormError("");
    setStatus("");

    if (!isDirty) {
      setFormError("No profile changes to save.");
      return;
    }

    let nextFormError = "";
    let nextEmailError = "";
    let nextPasswordError = "";

    if (nameChanged) {
      if (!combinedName) {
        nextFormError =
          "Enter at least a first or last name.";
      } else if (
        combinedName.length > MAX_NAME_LENGTH
      ) {
        nextFormError = `Full name must be ${MAX_NAME_LENGTH} characters or fewer.`;
      }
    }

    if (emailChanged) {
      if (!trimmedEmail) {
        nextEmailError =
          "Email address is required.";
      } else if (!isValidAdminEmail(trimmedEmail)) {
        nextEmailError =
          "Enter a valid email address.";
      } else if (!currentPassword) {
        nextPasswordError =
          "Current password is required to change your email.";
      }
    }

    setFormError(nextFormError);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (
      nextFormError ||
      nextEmailError ||
      nextPasswordError
    ) {
      toast.error(
        nextFormError ||
          nextEmailError ||
          nextPasswordError,
      );
      return;
    }

    const payload: UpdateProfileInput = {};

    if (nameChanged) {
      payload.name = combinedName;
    }

    if (emailChanged) {
      payload.email = trimmedEmail;
      payload.currentPassword = currentPassword;
    }

    try {
      setSaving(true);

      const updated = await updateProfile(payload);

      // Reflect the saved values immediately, then refresh the
      // shared auth user so the Topbar updates without a reload.
      applySavedProfile(updated);

      try {
        await refreshUser();
      } catch {
        toast.warning(
          "Profile saved, but the signed-in account could not be refreshed.",
        );
      }

      const successMessage = emailChanged
        ? "Profile updated. Use your new email address the next time you sign in."
        : "Profile updated successfully.";

      setStatus(successMessage);
      toast.success(successMessage);
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Unable to update your profile.",
      );
      const statusCode = getErrorStatus(error);
      const lowerMessage = message.toLowerCase();

      if (
        statusCode === 409 ||
        lowerMessage.includes("already in use")
      ) {
        setEmailError(message);
      } else if (
        lowerMessage.includes("password")
      ) {
        setPasswordError(message);
      } else if (
        emailChanged &&
        lowerMessage.includes("email")
      ) {
        setEmailError(message);
      } else {
        setFormError(message);
      }

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer size="lg">
      <PageHeader
        eyebrow="Account"
        title="User Profile"
        description="Manage your administrator identity and the personal information used to sign in to the console."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
        <Card
          title="Account Details"
          description="Your saved administrator identity."
          className="h-full"
        >
          <div className="flex flex-col items-center gap-6 text-center">
            <div className="flex flex-col items-center gap-3">
              <ProfileAvatar
                key={displayAvatar ?? "initials"}
                src={displayAvatar}
                name={displayName}
                email={displayEmail}
                uploading={avatarUploading}
                progress={avatarUploadProgress}
              />

              <input
                ref={avatarInputRef}
                type="file"
                accept={AVATAR_ACCEPT}
                className="sr-only"
                onChange={handleAvatarSelect}
                disabled={avatarBusy}
              />

              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={openAvatarPicker}
                  disabled={avatarBusy}
                  leftIcon={<Camera size={15} />}
                >
                  {displayAvatar
                    ? "Change Photo"
                    : "Upload Photo"}
                </Button>

                {displayAvatar && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setRemoveAvatarOpen(true)
                    }
                    disabled={avatarBusy}
                    className="text-negative-600 hover:text-negative-700"
                    leftIcon={<Trash2 size={15} />}
                  >
                    Remove
                  </Button>
                )}
              </div>

              <p className="text-xs text-faint">
                JPEG, PNG or WebP · up to 2 MB
              </p>

              {avatarError && (
                <p
                  role="alert"
                  className="max-w-xs text-xs leading-5 text-negative-700"
                >
                  {avatarError}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                Full Name
              </p>

              <h2 className="mt-1 break-words text-2xl font-semibold tracking-tight text-ink">
                {displayName}
              </h2>

              <p className="mt-1 truncate text-sm text-subtle">
                {displayEmail}
              </p>
            </div>

            <div className="w-full rounded-xl border border-line bg-surface-muted p-4 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <Fingerprint
                  size={15}
                  className="shrink-0 text-brand-600"
                />

                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
                  User ID
                </span>

                <Badge
                  variant="outline"
                  className="ml-auto"
                >
                  Read only
                </Badge>
              </div>

              <p className="mt-2 font-mono text-lg font-semibold text-ink-soft">
                {account.id}
              </p>

              <p className="mt-1.5 text-xs leading-5 text-faint">
                This identifier is assigned when your
                account is created and cannot be changed.
              </p>
            </div>

            <div className="flex w-full items-center gap-2.5 border-t border-line pt-5 text-left">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <ShieldCheck size={17} />
              </span>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  Administrator account
                </p>
                <p className="text-xs text-faint">
                  Protected by the admin console session.
                </p>
              </div>
            </div>
          </div>
        </Card>

        <Card
          title="Personal Information"
          description="Update the name and email address associated with your account."
          className="h-full"
        >
          {formError && (
            <div
              role="alert"
              className="mb-5 whitespace-pre-line rounded-xl border border-negative-100 bg-negative-50 px-4 py-3 text-sm text-negative-700"
            >
              {formError}
            </div>
          )}

          {status && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            >
              <CheckCircle2
                size={16}
                className="shrink-0"
              />
              {status}
            </div>
          )}

          <form
            id={formId}
            className="space-y-5"
            noValidate
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                id="profile-first-name"
                label="First Name"
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value);
                  clearFeedback();
                }}
                leftIcon={<UserRound size={16} />}
                autoComplete="given-name"
                maxLength={MAX_NAME_LENGTH}
                disabled={saving}
              />

              <Input
                id="profile-last-name"
                label="Last Name"
                value={lastName}
                onChange={(event) => {
                  setLastName(event.target.value);
                  clearFeedback();
                }}
                leftIcon={<UserRound size={16} />}
                autoComplete="family-name"
                maxLength={MAX_NAME_LENGTH}
                disabled={saving}
              />
            </div>

            <Input
              id="profile-email"
              label="Email Address"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError("");
                setPasswordError("");
                clearFeedback();
              }}
              leftIcon={<Mail size={16} />}
              autoComplete="email"
              spellCheck={false}
              error={emailError}
              hint={
                emailChanged
                  ? "Changing your email requires your current password."
                  : "Used to sign in to the admin console."
              }
              disabled={saving}
            />

            {emailChanged && (
              <Input
                id="profile-current-password"
                label="Current Password"
                type={
                  showCurrentPassword
                    ? "text"
                    : "password"
                }
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(
                    event.target.value,
                  );
                  setPasswordError("");
                  clearFeedback();
                }}
                leftIcon={<KeyRound size={16} />}
                autoComplete="current-password"
                placeholder="Confirm your current password"
                error={passwordError}
                hint="Required only when changing your email address."
                disabled={saving}
                rightIcon={
                  <button
                    type="button"
                    onClick={() =>
                      setShowCurrentPassword(
                        (value) => !value,
                      )
                    }
                    aria-label={
                      showCurrentPassword
                        ? "Hide current password"
                        : "Show current password"
                    }
                    className="text-faint transition hover:text-ink"
                  >
                    {showCurrentPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                }
              />
            )}

            <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p
                className="text-xs text-faint"
                role="status"
              >
                {isDirty
                  ? "You have unsaved profile changes."
                  : "Your profile is up to date."}
              </p>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleCancel}
                  disabled={!isDirty || saving}
                  leftIcon={<X size={15} />}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  form={formId}
                  loading={saving}
                  disabled={!isDirty || saving}
                  leftIcon={<Save size={15} />}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </Card>
      </div>

      {avatarDraft && (
        <AvatarEditorModal
          key={avatarDraft.url}
          imageUrl={avatarDraft.url}
          fileName={avatarDraft.file.name}
          uploading={avatarUploading}
          progress={avatarUploadProgress}
          error={avatarEditorError}
          onCancel={closeAvatarEditor}
          onSave={handleAvatarUpload}
        />
      )}

      {removeAvatarOpen && (
        <Modal
          title="Remove profile photo?"
          description="Your profile photo will be removed from the admin console and from Cloudinary."
          icon={<AlertTriangle size={20} />}
          iconClassName="bg-negative-50 text-negative-600"
          role="alertdialog"
          onClose={() => {
            if (!avatarRemoving) {
              setRemoveAvatarOpen(false);
            }
          }}
          closeDisabled={avatarRemoving}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setRemoveAvatarOpen(false)}
                disabled={avatarRemoving}
              >
                Cancel
              </Button>

              <Button
                variant="danger"
                onClick={() => {
                  void handleAvatarRemove();
                }}
                loading={avatarRemoving}
                disabled={avatarRemoving}
                leftIcon={<Trash2 size={15} />}
              >
                Remove photo
              </Button>
            </>
          }
        >
          <div className="px-5 py-5 sm:px-6">
            <p className="text-sm leading-6 text-subtle">
              Your initials will be shown in place of the
              photo until you upload a new one.
            </p>
          </div>
        </Modal>
      )}
    </PageContainer>
  );
}

export default function UserProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return <ProfilePageSkeleton />;
  }

  return (
    <UserProfileContent
      key={user.id}
      account={user}
    />
  );
}
