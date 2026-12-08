import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { maxPhotoBytes, maxProductPhotos, photoTypes } from "@/lib/catalog-fields";
import styles from "./admin.module.css";

export type ProductPhoto = { id: string; src: string } & ({ path: string } | { file: File });

export function ProductPhotos({ photos, onChange }: { photos: ProductPhoto[]; onChange: (photos: ProductPhoto[]) => void }) {
  const [error, setError] = useState("");
  const previews = useRef(new Set<string>());
  const limitsId = useId();

  useEffect(() => {
    const active = previews.current;
    return () => {
      active.forEach((src) => URL.revokeObjectURL(src));
      active.clear();
    };
  }, []);

  function add(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (files.length + photos.length > maxProductPhotos) {
      setError(`Puedes tener hasta ${maxProductPhotos} fotos en la ficha.`);
      return;
    }
    if (files.some((file) => !file.size || file.size > maxPhotoBytes || !photoTypes.includes(file.type))) {
      setError("Selecciona fotos JPG, PNG o WebP de hasta 3 MB cada una.");
      return;
    }
    setError("");
    onChange([...photos, ...files.map((file) => {
      const src = URL.createObjectURL(file);
      previews.current.add(src);
      return { id: src, src, file };
    })]);
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= photos.length) return;
    const next = [...photos];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onChange(next);
  }

  function remove(photo: ProductPhoto) {
    if (previews.current.delete(photo.src)) URL.revokeObjectURL(photo.src);
    onChange(photos.filter(({ id }) => id !== photo.id));
    setError("");
  }

  return (
    <fieldset className={styles.photoEditor}>
      <legend>Fotos del producto <span className={styles.muted}>({photos.length}/{maxProductPhotos})</span></legend>
      {photos.length > 0 && (
        <ol className={styles.photoList}>
          {photos.map((photo, index) => (
            <li key={photo.id}>
              <div className={styles.thumbnail}><Image src={photo.src} alt="" fill sizes="54px" unoptimized={"file" in photo} /></div>
              <div className={styles.photoLabel}>
                <strong>{index === 0 ? "Principal" : `Detalle ${index}`}</strong>
                {"file" in photo && <span className={styles.muted}>{photo.file.name}</span>}
              </div>
              <div className={styles.photoActions}>
                {index !== 0 && <button type="button" className={styles.iconButton} title={`Hacer principal la foto ${index + 1}`} onClick={() => move(index, 0)}>
                  <Star size={16} aria-hidden="true" />
                </button>}
                <button type="button" className={styles.iconButton} title={`Subir foto ${index + 1}`} onClick={() => move(index, index - 1)} disabled={index === 0}>
                  <ArrowUp size={16} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} title={`Bajar foto ${index + 1}`} onClick={() => move(index, index + 1)} disabled={index === photos.length - 1}>
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} title={`Quitar foto ${index + 1}`} onClick={() => remove(photo)}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <label className={styles.photoPicker}>
        <span className={styles.hiddenPhotoInput}>
          <input type="file" accept={photoTypes.join(",")} multiple onChange={add}
            aria-describedby={limitsId} disabled={photos.length === maxProductPhotos} />
        </span>
        <span className={styles.secondary}><ImagePlus size={16} aria-hidden="true" /> Agregar fotos</span>
      </label>
      <p id={limitsId} className={styles.muted}>JPG, PNG o WebP · hasta 3 MB por foto</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </fieldset>
  );
}
