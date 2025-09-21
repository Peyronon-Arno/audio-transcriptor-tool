import { CheckCircle, Copy, Download, Edit, FileText, Save } from 'lucide-react';
import { useState } from 'react';

const TranscriptionResult = ({
  transcription,
  fileName,
  modelUsed,
  processingTime,
  onTranscriptionUpdate,
  onDownload,
  language = 'fr',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(transcription);
  const [copied, setCopied] = useState(false);

  const handleSave = () => {
    onTranscriptionUpdate?.(editedText);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedText(transcription);
    setIsEditing(false);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(transcription);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Clipboard API non disponible, utilisation du fallback');
      // Fallback pour les navigateurs plus anciens
      const textArea = document.createElement('textarea');
      textArea.value = transcription;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err2) {
        console.error('Impossible de copier le texte');
      }

      document.body.removeChild(textArea);
    }
  };

  const getStats = () => {
    if (!transcription || typeof transcription !== 'string') {
      return { words: 0, characters: 0, sentences: 0 };
    }

    const cleanText = transcription.trim();
    const words = cleanText ? cleanText.split(/\s+/).length : 0;
    const characters = transcription.length;
    const sentences = cleanText
      ? cleanText.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
      : 0;

    return { words, characters, sentences };
  };

  const stats = getStats();

  const formatTime = (seconds) => {
    if (!seconds || seconds < 0) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return `${mins}m ${secs}s`;
  };

  // Nettoyer le texte pour l'affichage (enlever les caractères problématiques)
  const cleanDisplayText = transcription
    ? transcription
        .replace(/\u00a0/g, ' ') // Non-breaking space
        .replace(/\u2019/g, "'") // Apostrophe typographique
        .replace(/\u2018/g, "'") // Guillemet simple gauche
        .replace(/\u201c/g, '"') // Guillemet double gauche
        .replace(/\u201d/g, '"') // Guillemet double droit
        .replace(/\u2013/g, '-') // Tiret moyen
        .replace(/\u2014/g, '-') // Tiret long
        .replace(/\u2026/g, '...') // Points de suspension
        .trim()
    : '';

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header simplifié */}
      <div className="border-b p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <CheckCircle className="text-green-500 mr-2" size={24} />
            Transcription terminée
          </h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors inline-flex items-center"
            >
              <Edit size={16} className="mr-1" />
              {isEditing ? 'Annuler' : 'Éditer'}
            </button>
            <button
              onClick={copyToClipboard}
              className={`px-3 py-2 rounded-lg transition-colors inline-flex items-center ${
                copied
                  ? 'text-green-600 bg-green-50'
                  : 'text-blue-600 hover:text-blue-800 hover:bg-blue-50'
              }`}
            >
              <Copy size={16} className="mr-1" />
              {copied ? 'Copié!' : 'Copier'}
            </button>
            <button
              onClick={onDownload}
              className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center"
            >
              <Download size={16} className="mr-2" />
              Télécharger
            </button>
          </div>
        </div>

        {/* Statistiques simplifiées */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <div className="font-semibold text-gray-900">{stats.words}</div>
            <div className="text-gray-600">Mots</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <div className="font-semibold text-gray-900">{stats.characters}</div>
            <div className="text-gray-600">Caractères</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <div className="font-semibold text-gray-900">{stats.sentences}</div>
            <div className="text-gray-600">Phrases</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <div className="font-semibold text-gray-900">{formatTime(processingTime)}</div>
            <div className="text-gray-600">Temps</div>
          </div>
        </div>
      </div>

      {/* Contenu de la transcription simplifié */}
      <div className="p-6">
        {isEditing ? (
          <div className="space-y-4">
            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full h-80 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y"
              placeholder="Modifiez votre transcription ici..."
              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
            />
            <div className="flex justify-end space-x-2">
              <button
                onClick={handleCancel}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors inline-flex items-center"
              >
                <Save size={16} className="mr-2" />
                Sauvegarder
              </button>
            </div>
          </div>
        ) : (
          <div className="border border-gray-200 rounded-lg bg-gray-50 max-h-80 overflow-y-auto">
            <div className="p-4">
              <div
                className="whitespace-pre-wrap text-sm text-gray-800 leading-relaxed"
                style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
              >
                {cleanDisplayText}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Informations techniques */}
      <div className="border-t bg-gray-50 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between text-sm text-gray-600">
          <div className="flex items-center space-x-4 flex-wrap">
            <span className="flex items-center">
              <FileText size={16} className="mr-1" />
              {fileName}
            </span>
            <span>Modèle: {modelUsed.toUpperCase()}</span>
            <span>Langue: {language.toUpperCase()}</span>
          </div>
          <div className="text-xs text-gray-500 mt-2 md:mt-0">
            Transcrit le{' '}
            {new Date().toLocaleDateString('fr-FR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TranscriptionResult;
