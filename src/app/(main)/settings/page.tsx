"use client";
import { bucketName, supabase } from "@/app/config/superbase.config";
import React, { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { LuChevronDown, LuLock, LuPlus } from "react-icons/lu";
import { getDBUser, saveDBUser } from "@/app/helpers/user";
import useUser, { refreshUser } from "@/app/hooks/getUser";
import Avatar from "@/app/components/ui/Avatar";
import Spinner from "@/app/components/Spinner";
import { Skeleton } from "@/app/components/ui/Skeleton";

const Row = ({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) => (
  <div className="grid items-start gap-2 border-t border-hair px-[26px] py-[22px] first:border-t-0 md:grid-cols-[220px_minmax(0,1fr)] md:gap-7">
    <div>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {hint && <p className="mt-1 text-[13px] leading-snug text-mute">{hint}</p>}
    </div>
    <div>{children}</div>
  </div>
);

const Settings = () => {
  const [preview, setPreview] = useState<string | null>(null);
  const [loadingData, setloadingData] = useState(true);
  const [profileData, setprofileData] = useState({
    email: "",
    username: "",
    gender: "",
  });
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setuploadedUrl] = useState("");
  const [saving, setsaving] = useState(false);
  const [user] = useUser();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;

      // Show local preview
      setPreview(URL.createObjectURL(file));
      setUploading(true);

      const user = await supabase.auth.getUser();

      if (!user || user?.error) {
        setPreview(null);
        toast.error(user?.error?.message || "Failed to upload picture");
        return;
      }
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.data?.user?.id}.${fileExt}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(bucketName || "")
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        setPreview(null);
        console.log(uploadError);
        toast.error("Failed to upload picture");
        return;
      }

      // Get public URL
      const { data } = await supabase.storage.from(bucketName || "").getPublicUrl(fileName);
      setuploadedUrl(data.publicUrl);
    } catch (err) {
      toast.error("Failed to upload picture");
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const submitProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profileData.username) {
      return toast.error("Username is required");
    }

    if (!user.email || !user.supabaseUserId) {
      return toast.error("Missing required profile information");
    }

    setsaving(true);
    try {
      const dbUser = await saveDBUser(
        user.email,
        profileData.username,
        user.supabaseUserId,
        uploadedUrl,
        profileData.gender,
        true
      );

      if (!dbUser || dbUser?.error) {
        toast.error("Failed to save profile");
        console.error(dbUser.error);
      } else {
        toast.success("Saved Profile successfully");
        refreshUser(); // so the sidebar shows the new name and photo
      }
    } catch (error) {
      toast.error("Failed to save profile");
      console.error(error);
    }
    setsaving(false);
  };

  const fetchProfile = async () => {
    if (!user.email) return;
    setloadingData(true);
    const tempUser = await getDBUser(user.email);

    if (tempUser?.user) {
      setprofileData({
        email: tempUser.user?.email || "",
        gender: tempUser.user?.gender || "",
        username: tempUser.user?.name || "",
      });

      setuploadedUrl(tempUser.user?.profileImageUrl);
    } else {
      toast.error("Failed to fetch profile");
    }
    setloadingData(false);
  };

  useEffect(() => {
    if (user.id) {
      fetchProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  const busy = loadingData || !user.id;

  return (
    <div className="mx-auto flex max-w-[980px] flex-col gap-[22px]">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">Profile</h1>
        <p className="mt-1.5 text-[15px] text-mute">How you appear in Danq.</p>
      </div>

      <form className="panel" onSubmit={submitProfile}>
        <Row label="Profile image" hint="Click the image to upload a new one.">
          <div className="flex items-center gap-4">
            <label htmlFor="profileImage" className="relative cursor-pointer">
              {busy ? (
                <Skeleton className="h-[72px] w-[72px] rounded-full" />
              ) : (
                <Avatar
                  name={profileData.username}
                  src={preview || uploadedUrl || undefined}
                  className="h-[72px] w-[72px] text-[22px]"
                />
              )}
              <span
                aria-hidden
                className="absolute -bottom-0.5 -right-0.5 grid h-[26px] w-[26px] place-items-center rounded-full border-[3px] border-panel bg-signal text-canvas"
              >
                {uploading ? <Spinner className="h-3 w-3" /> : <LuPlus className="text-xs" strokeWidth={2.6} />}
              </span>
            </label>
            <label htmlFor="profileImage" className="btn-ghost !h-9 cursor-pointer">
              Upload image
            </label>
            <input
              type="file"
              id="profileImage"
              name="profileImage"
              accept="image/*"
              className="sr-only"
              onChange={handleFileChange}
            />
          </div>
        </Row>

        <Row label="Username" htmlFor="username">
          {busy ? (
            <Skeleton className="h-[42px] max-w-[420px]" />
          ) : (
            <input
              type="text"
              id="username"
              name="username"
              className="field max-w-[420px]"
              placeholder="Enter your username"
              value={profileData.username}
              onChange={(e) => setprofileData({ ...profileData, username: e.target.value })}
            />
          )}
        </Row>

        <Row label="Email" htmlFor="email" hint="Can't be changed.">
          {busy ? (
            <Skeleton className="h-[42px] max-w-[420px]" />
          ) : (
            <div className="relative max-w-[420px]">
              <input
                type="text"
                id="email"
                name="email"
                className="field !pr-10"
                disabled
                value={profileData.email}
                readOnly
              />
              <LuLock className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[15px] text-dim" />
            </div>
          )}
        </Row>

        <Row label="Gender" htmlFor="gender">
          {busy ? (
            <Skeleton className="h-[42px] max-w-[420px]" />
          ) : (
            <div className="relative max-w-[420px]">
              <select
                id="gender"
                name="gender"
                className="field cursor-pointer appearance-none !pr-9"
                value={profileData.gender}
                onChange={(e) => setprofileData({ ...profileData, gender: e.target.value })}
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
              <LuChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-mute" />
            </div>
          )}
        </Row>

        <div className="flex justify-end border-t border-hair px-[26px] py-[18px]">
          <button type="submit" className="btn" disabled={saving || uploading || busy}>
            {saving ? (
              <>
                <Spinner /> Saving…
              </>
            ) : (
              "Save changes"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
