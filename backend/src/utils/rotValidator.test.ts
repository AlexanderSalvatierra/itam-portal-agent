import {
  isRotFile,
  scanFolderForRot,
  filterNonRotItems,
  ROT_EXTENSIONS,
  ROT_FOLDERS,
} from "./rotValidator";
import { BackupScanItem } from "../types";

describe("rotValidator", () => {
  describe("isRotFile", () => {
    it("flags .mp4 files as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Videos\\movie.mp4");
      expect(result.isRot).toBe(true);
      expect(result.reason).toContain(".mp4");
    });

    it("flags .mp3 files as ROT", () => {
      const result = isRotFile("/home/user/Music/song.mp3");
      expect(result.isRot).toBe(true);
      expect(result.reason).toContain(".mp3");
    });

    it("flags .avi files as ROT", () => {
      const result = isRotFile("D:\\media\\clip.avi");
      expect(result.isRot).toBe(true);
    });

    it("flags .mkv files as ROT", () => {
      const result = isRotFile("video.mkv");
      expect(result.isRot).toBe(true);
      expect(result.reason).toContain(".mkv");
    });

    it("flags .mov files as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Videos\\presentation.mov");
      expect(result.isRot).toBe(true);
    });

    it("flags .wmv files as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Videos\\old.wmv");
      expect(result.isRot).toBe(true);
    });

    it("does not flag .docx files as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Documents\\report.docx");
      expect(result.isRot).toBe(false);
    });

    it("does not flag .xlsx files as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Documents\\data.xlsx");
      expect(result.isRot).toBe(false);
    });

    it("does not flag .pdf files as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Documents\\guide.pdf");
      expect(result.isRot).toBe(false);
    });

    it("flags Downloads folder as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Downloads\\file.txt");
      expect(result.isRot).toBe(true);
      expect(result.reason).toContain("Downloads");
    });

    it("flags Music folder as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Music\\playlist.m3u");
      expect(result.isRot).toBe(true);
    });

    it("flags Videos folder as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\Videos\\clip.mp4");
      expect(result.isRot).toBe(true);
    });

    it("flags Pictures folder as ROT even for non-media", () => {
      const result = isRotFile("C:\\Users\\test\\Pictures\\scan.pdf");
      expect(result.isRot).toBe(true);
    });

    it("flags Temp folder as ROT", () => {
      const result = isRotFile("C:\\Users\\test\\AppData\\Local\\Temp\\tmp123.tmp");
      expect(result.isRot).toBe(true);
    });

    it("accepts regular document folders", () => {
      const result = isRotFile("C:\\Users\\test\\Documents\\project\\spec.docx");
      expect(result.isRot).toBe(false);
    });
  });

  describe("scanFolderForRot", () => {
    it("marks ROT items correctly in a batch", () => {
      const items: BackupScanItem[] = [
        {
          path: "C:\\Users\\test\\Documents\\work.xlsx",
          name: "work.xlsx",
          isDirectory: false,
          size: 1024,
          modifiedAt: new Date().toISOString(),
          isRot: false,
        },
        {
          path: "C:\\Users\\test\\Videos\\fun.mp4",
          name: "fun.mp4",
          isDirectory: false,
          size: 5000000,
          modifiedAt: new Date().toISOString(),
          isRot: false,
        },
        {
          path: "C:\\Users\\test\\Desktop\\notes.txt",
          name: "notes.txt",
          isDirectory: false,
          size: 512,
          modifiedAt: new Date().toISOString(),
          isRot: false,
        },
      ];

      const result = scanFolderForRot(items);

      expect(result[0].isRot).toBe(false);
      expect(result[1].isRot).toBe(true);
      expect(result[1].rotReason).toContain(".mp4");
      expect(result[2].isRot).toBe(false);
    });
  });

  describe("filterNonRotItems", () => {
    it("removes ROT items from the list", () => {
      const items: BackupScanItem[] = [
        {
          path: "C:\\docs\\file.docx",
          name: "file.docx",
          isDirectory: false,
          size: 2048,
          modifiedAt: new Date().toISOString(),
          isRot: false,
        },
        {
          path: "C:\\Videos\\movie.avi",
          name: "movie.avi",
          isDirectory: false,
          size: 999999,
          modifiedAt: new Date().toISOString(),
          isRot: true,
          rotReason: "Media file excluded: .avi",
        },
      ];

      const result = filterNonRotItems(items);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("file.docx");
    });

    it("returns empty when all items are ROT", () => {
      const items: BackupScanItem[] = [
        {
          path: "C:\\Music\\song.mp3",
          name: "song.mp3",
          isDirectory: false,
          size: 4000,
          modifiedAt: new Date().toISOString(),
          isRot: true,
        },
      ];

      expect(filterNonRotItems(items)).toHaveLength(0);
    });
  });

  describe("ROT extension set", () => {
    it("contains all required media extensions", () => {
      const required = [".mp4", ".mp3", ".avi", ".mkv", ".mov", ".wmv"];
      required.forEach((ext) => {
        expect(ROT_EXTENSIONS.has(ext)).toBe(true);
      });
    });
  });

  describe("ROT folder set", () => {
    it("contains all required folder names", () => {
      const required = ["Downloads", "Music", "Videos", "Pictures"];
      required.forEach((folder) => {
        expect(ROT_FOLDERS.has(folder)).toBe(true);
      });
    });
  });
});
