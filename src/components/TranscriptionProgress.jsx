import { AlertCircle, Clock, Loader, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';

const TranscriptionProgress = ({
  progress = 0,
  modelSize = 'base',
  fileName = '',
  currentStep = 'loading',
  error = null,
  startTime = null, // Nouveau prop pour calculer le temps écoulé
}) => {
  const [elapsedTime, setElapsedTime] = useState(0);

  // Calculer le temps écoulé et le temps restant dynamique
  useEffect(() => {
    if (!startTime || error) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.floor((now - startTime) / 1000);
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, progress, error]);

  const getStepInfo = (step) => {
    const steps = {
      loading: {
        title: 'Chargement du modèle',
        description: `Initialisation du modèle ${modelSize}...`,
        icon: Loader,
        color: 'blue',
      },
      processing: {
        title: 'Analyse audio',
        description: 'Conversion de la parole en texte...',
        icon: Zap,
        color: 'green',
      },
      finalizing: {
        title: 'Finalisation',
        description: 'Nettoyage et formatage du texte...',
        icon: Clock,
        color: 'purple',
      },
      error: {
        title: 'Erreur',
        description: error || 'Une erreur est survenue',
        icon: AlertCircle,
        color: 'red',
      },
    };

    return steps[step] || steps.loading;
  };

  const stepInfo = getStepInfo(currentStep);
  const StepIcon = stepInfo.icon;

  const getModelInfo = (model) => {
    const models = {
      tiny: { size: '39 MB', speed: 'Ultra rapide', accuracy: 'Basique' },
      base: { size: '142 MB', speed: 'Rapide', accuracy: 'Bonne' },
      small: { size: '466 MB', speed: 'Moyen', accuracy: 'Très bonne' },
      medium: { size: '1.5 GB', speed: 'Lent', accuracy: 'Excellente' },
      large: { size: '2.9 GB', speed: 'Très lent', accuracy: 'Maximum' },
    };

    return models[model] || models.base;
  };

  const modelInfo = getModelInfo(modelSize);

  const formatTime = (seconds) => {
    if (!seconds || seconds < 0) return null;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    if (mins >= 60) {
      const hours = Math.floor(mins / 60);
      const remainingMins = mins % 60;
      return `${hours}h ${remainingMins}m`;
    }

    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  const getColorClasses = (color) => {
    const colors = {
      blue: {
        bg: 'bg-blue-100',
        text: 'text-blue-600',
        progress: 'from-blue-500 to-blue-600',
      },
      green: {
        bg: 'bg-green-100',
        text: 'text-green-600',
        progress: 'from-green-500 to-green-600',
      },
      purple: {
        bg: 'bg-purple-100',
        text: 'text-purple-600',
        progress: 'from-purple-500 to-purple-600',
      },
      red: {
        bg: 'bg-red-100',
        text: 'text-red-600',
        progress: 'bg-red-500',
      },
    };
    return colors[color] || colors.blue;
  };

  const colorClasses = getColorClasses(stepInfo.color);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Transcription en cours</h3>
        <div className="text-right">
          <div className="text-2xl font-bold text-blue-600">{Math.round(progress)}%</div>
          <div className="text-sm space-y-1">
            {/* Temps écoulé */}
            <div className="text-gray-500">Écoulé: {formatTime(elapsedTime)}</div>
          </div>
        </div>
      </div>

      {/* Barre de progression avec animation améliorée */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">Progression</span>
          <span className="text-sm text-gray-500">{Math.round(progress)}/100</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ease-out rounded-full ${
              error ? 'bg-red-500' : `bg-gradient-to-r ${colorClasses.progress}`
            }`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
          {/* Effet de brillance pour indiquer l'activité */}
          {!error && progress < 100 && (
            <div className="relative -mt-3 h-3 rounded-full overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30 -skew-x-12 animate-pulse" />
            </div>
          )}
        </div>
      </div>

      {/* Étape actuelle avec couleur dynamique */}
      <div className="flex items-center mb-6">
        <div className={`p-2 rounded-full mr-4 ${colorClasses.bg} ${colorClasses.text}`}>
          <StepIcon
            size={20}
            className={error ? '' : currentStep === 'finalizing' ? 'animate-pulse' : 'animate-spin'}
          />
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-gray-900">{stepInfo.title}</h4>
        </div>
      </div>

      {/* Statistiques en temps réel */}
      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          {/* Fichier */}
          <div>
            <h5 className="font-medium text-gray-700 mb-2">Fichier</h5>
            <div className="space-y-1">
              <div className="truncate" title={fileName}>
                <span className="text-gray-600">Nom:</span>{' '}
                <span className="font-mono text-xs">{fileName}</span>
              </div>
            </div>
          </div>

          {/* Modèle */}
          <div>
            <h5 className="font-medium text-gray-700 mb-2">Modèle</h5>
            <div className="space-y-1">
              <div>
                <span className="text-gray-600">Type:</span>{' '}
                <span className="font-mono uppercase">{modelSize}</span>
              </div>
              <div>
                <span className="text-gray-600">Taille:</span> <span>{modelInfo.size}</span>
              </div>
            </div>
          </div>

          {/* Performance en temps réel */}
          <div>
            <h5 className="font-medium text-gray-700 mb-2">Performance</h5>
            <div className="space-y-1">
              <div>
                <span className="text-gray-600">Précision:</span> <span>{modelInfo.accuracy}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Conseils contextuels selon l'étape */}
        <div className="border-t pt-3 mt-3">
          <div className="flex items-start">
            <div className="flex-shrink-0 mt-1">
              <div
                className={`w-2 h-2 rounded-full ${
                  stepInfo.color === 'red'
                    ? 'bg-red-400'
                    : stepInfo.color === 'green'
                      ? 'bg-green-400'
                      : stepInfo.color === 'purple'
                        ? 'bg-purple-400'
                        : 'bg-blue-400'
                }`}
              ></div>
            </div>
            <div className="ml-3 text-sm text-gray-600">
              {currentStep === 'loading' &&
                `Chargement du modèle ${modelSize} (${modelInfo.size}). Cette étape peut prendre quelques secondes.`}
              {currentStep === 'processing' &&
                `Analyse audio en cours. Le modèle ${modelSize} traite votre fichier avec une précision ${modelInfo.accuracy.toLowerCase()}.`}
              {currentStep === 'finalizing' &&
                'Dernières optimisations du texte transcrit. Presque terminé !'}
              {currentStep === 'error' && error}
            </div>
          </div>
        </div>
      </div>

      {/* Messages d'aide contextuels */}
      {!error && (
        <div
          className={`mt-4 p-3 border rounded-lg ${
            currentStep === 'processing'
              ? 'bg-green-50 border-green-200'
              : currentStep === 'finalizing'
                ? 'bg-purple-50 border-purple-200'
                : 'bg-blue-50 border-blue-200'
          }`}
        >
          <p
            className={`text-sm ${
              currentStep === 'processing'
                ? 'text-green-800'
                : currentStep === 'finalizing'
                  ? 'text-purple-800'
                  : 'text-blue-800'
            }`}
          >
            <strong>
              {currentStep === 'loading' && 'Patience:'}
              {currentStep === 'processing' && 'En cours:'}
              {currentStep === 'finalizing' && 'Presque fini:'}
            </strong>{' '}
            {currentStep === 'loading' &&
              'Le modèle se charge. Plus il est volumineux, plus il est précis !'}
            {currentStep === 'processing' && `Transcription active.`}
            {currentStep === 'finalizing' &&
              'Nettoyage du texte et finalisation. Quelques secondes encore !'}
          </p>
        </div>
      )}

      {/* Erreur */}
      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800">
            <strong>Erreur:</strong> {error}
          </p>
        </div>
      )}
    </div>
  );
};

export default TranscriptionProgress;
