import {
  MAX_ADMIN_AVATAR_BYTES,
  validateAdminAvatarFile,
} from "./admin-avatar.validation";

function file(
  buffer: Buffer,
  mimetype: string,
) {
  return { buffer, mimetype };
}

const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10,
]);

const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d,
]);

const WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46, // RIFF
  0x24, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, // WEBP
]);

describe("validateAdminAvatarFile", () => {
  it("accepts JPEG, PNG and WebP signatures", () => {
    expect(
      validateAdminAvatarFile(
        file(JPEG, "image/jpeg"),
      ),
    ).toBeNull();

    expect(
      validateAdminAvatarFile(
        file(PNG, "image/png"),
      ),
    ).toBeNull();

    expect(
      validateAdminAvatarFile(
        file(WEBP, "image/webp"),
      ),
    ).toBeNull();
  });

  it("normalizes the non-standard image/jpg MIME type", () => {
    expect(
      validateAdminAvatarFile(
        file(JPEG, "image/jpg"),
      ),
    ).toBeNull();
  });

  it("rejects SVG MIME types", () => {
    expect(
      validateAdminAvatarFile(
        file(
          Buffer.from("<svg></svg>"),
          "image/svg+xml",
        ),
      ),
    ).toContain("SVG");
  });

  it("rejects SVG contents even when the MIME type is spoofed", () => {
    expect(
      validateAdminAvatarFile(
        file(
          Buffer.from(
            "\uFEFF  <?xml version=\"1.0\"?><svg></svg>",
          ),
          "image/png",
        ),
      ),
    ).toContain("SVG");
  });

  it("rejects unsupported MIME types", () => {
    expect(
      validateAdminAvatarFile(
        file(Buffer.from("GIF89a"), "image/gif"),
      ),
    ).toContain("JPEG, PNG or WebP");
  });

  it("rejects files whose signature is missing", () => {
    expect(
      validateAdminAvatarFile(
        file(Buffer.from("not an image"), "image/png"),
      ),
    ).toContain("not a valid");
  });

  it("rejects a MIME type that does not match the signature", () => {
    expect(
      validateAdminAvatarFile(
        file(JPEG, "image/png"),
      ),
    ).toContain("do not match");
  });

  it("rejects files larger than 2 MB", () => {
    const oversized = Buffer.alloc(
      MAX_ADMIN_AVATAR_BYTES + 1,
    );
    JPEG.copy(oversized);

    expect(
      validateAdminAvatarFile(
        file(oversized, "image/jpeg"),
      ),
    ).toContain("2 MB");
  });

  it("rejects empty uploads", () => {
    expect(
      validateAdminAvatarFile(
        file(Buffer.alloc(0), "image/jpeg"),
      ),
    ).toContain("empty");
  });

  it("rejects a missing file", () => {
    expect(validateAdminAvatarFile(undefined)).toContain(
      "Choose a profile photo",
    );
  });
});
