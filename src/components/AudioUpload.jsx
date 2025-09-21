import { FileAudio, X } from 'lucide-react';
import { useCallback, useRef } from 'react';

const AudioUpload = ({
  audioFile,
  onFileSelect,
  onFileRemove,
  isTranscribing = false,
  supportedFormats = ['.mp3', '.wav', '.m4a', '.flac', '.ogg'],
}) => {
  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);

  const handleDragOver = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (dropZoneRef.current && !isTranscribing) {
        dropZoneRef.current.classList.add('border-blue-500', 'bg-blue-50');
      }
    },
    [isTranscribing],
  );

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropZoneRef.current && !dropZoneRef.current.contains(e.relatedTarget)) {
      dropZoneRef.current.classList.remove('border-blue-500', 'bg-blue-50');
    }
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (dropZoneRef.current) {
        dropZoneRef.current.classList.remove('border-blue-500', 'bg-blue-50');
      }

      if (isTranscribing) return;

      const files = Array.from(e.dataTransfer.files);
      const validAudioFile = files.find((file) =>
        supportedFormats.some((format) => file.name.toLowerCase().endsWith(format)),
      );

      if (validAudioFile) {
        onFileSelect(validAudioFile);
      }
    },
    [supportedFormats, onFileSelect, isTranscribing],
  );

  const handleFileInputChange = (e) => {
    const file = e.target.files[0];
    if (file && !isTranscribing) {
      onFileSelect(file);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">Fichier Audio</h2>

      <div
        ref={dropZoneRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200
          ${
            isTranscribing
              ? 'border-gray-200 bg-gray-50 cursor-not-allowed'
              : 'border-gray-300 hover:border-blue-400 cursor-pointer'
          }
        `}
        onClick={() => !isTranscribing && fileInputRef.current?.click()}
      >
        <FileAudio
          size={48}
          className={`mx-auto mb-4 ${isTranscribing ? 'text-gray-300' : 'text-gray-400'}`}
        />

        {!audioFile ? (
          <>
            <h3
              className={`text-lg font-medium mb-2 ${
                isTranscribing ? 'text-gray-400' : 'text-gray-900'
              }`}
            >
              Glissez votre fichier audio ici
            </h3>
            <p className="text-gray-500 mb-4">ou cliquez pour sélectionner un fichier</p>
            <button
              className={`px-6 py-2 rounded-lg transition-colors ${
                isTranscribing
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
              disabled={isTranscribing}
            >
              {isTranscribing ? 'Transcription en cours...' : 'Choisir un fichier'}
            </button>
          </>
        ) : (
          <div className="text-left max-w-md mx-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-gray-900 truncate">{audioFile.name}</h4>
                <div className="text-sm text-gray-600 mt-1">
                  <div>Taille: {formatFileSize(audioFile.size)}</div>
                  <div>Type: {audioFile.type || 'Type inconnu'}</div>
                </div>
              </div>

              {!isTranscribing && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onFileRemove();
                  }}
                  className="ml-3 p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                  title="Supprimer le fichier"
                >
                  <X size={20} />
                </button>
              )}
            </div>

            {isTranscribing && (
              <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                Transcription en cours... Veuillez patienter.
              </div>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={supportedFormats.join(',')}
          onChange={handleFileInputChange}
          disabled={isTranscribing}
          className="hidden"
        />
      </div>

      {/* Formats supportés */}
      <div className="mt-4">
        <p className="text-sm text-gray-600 mb-2">Formats supportés :</p>
        <div className="flex flex-wrap gap-2">
          {supportedFormats.map((format) => (
            <span
              key={format}
              className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded font-mono"
            >
              {format.toUpperCase().substring(1)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AudioUpload;
