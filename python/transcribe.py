import whisper
import sys
import json
import time
import warnings
import io

# Forcer l'encodage UTF-8 pour stdout
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")


def transcribe_audio(file_path, model_size="base"):
    """
    Transcrit un fichier audio avec Whisper
    """
    start_time = time.time()

    try:
        print("Loading model...", flush=True)
        model = whisper.load_model(model_size)

        print("Starting transcription...", flush=True)

        # Supprimer les warnings FP16 qui encombrent la sortie
        warnings.filterwarnings("ignore", message="FP16 is not supported on CPU")

        result = model.transcribe(
            file_path,
            language="fr",
            fp16=False,
            verbose=False,  # Réduire les logs Whisper
        )

        processing_time = time.time() - start_time

        # Nettoyer le texte pour éviter les caractères problématiques
        clean_text = result["text"].strip()

        # Remplacer les caractères non-breaking space et autres caractères spéciaux
        clean_text = clean_text.replace("\u00a0", " ")  # Non-breaking space
        clean_text = clean_text.replace("\u2019", "'")  # Right single quotation mark
        clean_text = clean_text.replace("\u2018", "'")  # Left single quotation mark
        clean_text = clean_text.replace("\u201c", '"')  # Left double quotation mark
        clean_text = clean_text.replace("\u201d", '"')  # Right double quotation mark
        clean_text = clean_text.replace("\u2013", "-")  # En dash
        clean_text = clean_text.replace("\u2014", "-")  # Em dash
        clean_text = clean_text.replace("\u2026", "...")  # Ellipsis

        return {
            "success": True,
            "text": clean_text,
            "language": result.get("language", "fr"),
            "processingTime": processing_time,
        }

    except FileNotFoundError:
        return {"success": False, "error": f"Fichier non trouvé: {file_path}"}
    except Exception as e:
        return {"success": False, "error": f"Erreur de transcription: {str(e)}"}


def main():
    if len(sys.argv) != 3:
        result = {
            "success": False,
            "error": "Usage: python transcribe.py <file_path> <model_size>",
        }
        print(
            json.dumps(result, ensure_ascii=False, indent=None, separators=(",", ":")),
            flush=True,
        )
        sys.exit(1)

    file_path = sys.argv[1]
    model_size = sys.argv[2]

    # Valider le modèle
    valid_models = ["tiny", "base", "small", "medium", "large"]
    if model_size not in valid_models:
        result = {
            "success": False,
            "error": f"Modèle invalide. Utilisez: {', '.join(valid_models)}",
        }
        print(
            json.dumps(result, ensure_ascii=False, indent=None, separators=(",", ":")),
            flush=True,
        )
        sys.exit(1)

    # Lancer la transcription
    result = transcribe_audio(file_path, model_size)

    # Retourner le résultat en JSON avec encodage UTF-8 explicite
    print(
        json.dumps(result, ensure_ascii=False, indent=None, separators=(",", ":")),
        flush=True,
    )


if __name__ == "__main__":
    main()
