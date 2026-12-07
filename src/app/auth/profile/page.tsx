"use client";
import { bucketName, supabase } from "@/app/config/superbase.config";
import React, { FormEvent, useState } from "react";
import { LuCamera } from "react-icons/lu";
import toast from "react-hot-toast";
import { saveDBUser } from "@/app/helpers/user";
import { useRouter } from "next/navigation";
import Spinner from "@/app/components/Spinner";

const Profile = () => {
  const [preview, setPreview] = useState<string | null>(null);
  const [profileData, setprofileData] = useState({
    username: "",
    gendder: "",
  });
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setuploadedUrl] = useState("");
  const [userData, setuserData] = useState<{ [key: string]: any }>({});
  const [saving, setsaving] = useState(false);

  const router = useRouter();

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
        setUploading(false);
        // toast
        toast.error(user?.error?.message || "Failed to upload picture");
      }
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.data?.user?.id}.${fileExt}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from(bucketName || "")
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        setUploading(false);
        setPreview(null);
        console.log(uploadError);
        toast.error("Failed to upload picture");
      }

      // Get public URL
      const { data } = await supabase.storage
        .from(bucketName || "")
        .getPublicUrl(fileName);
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

    setsaving(true);
    try {
      const user = await supabase.auth.getUser();
      if (!user || user?.error) {
        // toast
        toast.error(user?.error?.message || "Failed to fetch user session");
        return setsaving(false);
      }

      const dbUser = await saveDBUser(
        user.data?.user?.email || "",
        profileData.username,
        user.data?.user.id,
        uploadedUrl,
        profileData.gendder
      );

      if (!dbUser || dbUser?.error) {
        toast.error("Failed to submit profile information");
        setsaving(false);
        return console.error(dbUser.error);
      } else {
        setsaving(false);
        router.replace("/dashboard");
        toast.success("Saved Profile successfully");
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <form className="flex flex-col gap-[18px]" onSubmit={submitProfile}>
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em]">Set up your profile</h1>
        <p className="mt-1.5 text-sm text-mute">One step before your dashboard.</p>
      </div>

      <label
        htmlFor="profileImage"
        className="flex cursor-pointer items-center gap-3.5 focus-within:outline-2 focus-within:outline-signal"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="Your profile"
            className="h-16 w-16 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-dashed border-[#3a4150] bg-raised text-mute">
            <LuCamera className="text-[22px]" />
          </span>
        )}
        <span>
          <span className="block text-sm font-medium">Profile photo</span>
          <span className="mt-0.5 block text-xs text-mute">
            {uploading ? "Uploading…" : "Optional · click to upload"}
          </span>
        </span>
      </label>
      <input
        type="file"
        id="profileImage"
        name="profileImage"
        accept="image/*"
        className="sr-only"
        onChange={handleFileChange}
      />

      <div>
        <label className="label !mb-1.5" htmlFor="username">
          Username
        </label>
        <input
          type="text"
          id="username"
          name="username"
          className="field"
          placeholder="Enter your username"
          value={profileData.username}
          onChange={(e) => {
            setprofileData({ ...profileData, username: e.target.value });
          }}
        />
      </div>

      <div>
        <label className="label !mb-1.5" htmlFor="gender">
          Gender
        </label>

        <select
          id="gender"
          name="gender"
          className="field"
          value={profileData.gendder}
          onChange={(e) => {
            setprofileData({ ...profileData, gendder: e.target.value });
          }}
        >
          <option value="">Select gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </div>

      <button type="submit" className="btn h-11 w-full" disabled={saving || uploading}>
        {saving ? (
          <>
            <Spinner /> Saving…
          </>
        ) : (
          "Continue to dashboard"
        )}
      </button>
    </form>
  );
};

export default Profile;
