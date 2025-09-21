const { app, BrowserWindow, ipcMain } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const os = require('os');

const isDev = !app.isPackaged;

function createWindow() {
  // Déterminer le chemin du preload
  let preloadPath;
  if (isDev) {
    preloadPath = path.join(__dirname, 'preload.cjs');
  } else {
    // En production, le preload est dans app.asar.unpacked
    preloadPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'electron', 'preload.cjs');
  }

  console.log('Preload path:', preloadPath);
  console.log('Preload exists:', require('fs').existsSync(preloadPath));

  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: preloadPath,
    },
    show: false,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    const indexPath = path.join(app.getAppPath(), 'dist', 'index.html');
    console.log('Index path:', indexPath);
    console.log('Index exists:', require('fs').existsSync(indexPath));
    mainWindow.loadFile(indexPath);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });
}
// === IPC HANDLERS pour la transcription ===

// Sauvegarder fichier temporaire
ipcMain.handle('save-temp-file', async (event, fileBuffer, originalName) => {
  try {
    const tempDir = os.tmpdir();
    const fileExtension = path.extname(originalName);
    const tempFileName = `transcriptor_${Date.now()}${fileExtension}`;
    const tempFilePath = path.join(tempDir, tempFileName);

    await fs.writeFile(tempFilePath, Buffer.from(fileBuffer));

    return {
      success: true,
      filePath: tempFilePath,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
});

// Nettoyer fichier temporaire
ipcMain.handle('cleanup-temp-file', async (event, filePath) => {
  try {
    await fs.unlink(filePath);
    return { success: true };
  } catch (error) {
    console.warn('Erreur nettoyage fichier temp:', error);
    return { success: false, error: error.message };
  }
});

// Transcription principale
ipcMain.handle('transcribe-audio', async (event, filePath, modelSize) => {
  return new Promise((resolve) => {
    try {
      // Correction du chemin vers le script Python
      const pythonScript = isDev
        ? path.join(__dirname, '..', 'python', 'transcribe.py') // Remonter d'un niveau depuis electron/
        : path.join(process.resourcesPath, 'python', 'transcribe.py');

      console.log('Lancement transcription:', {
        filePath,
        modelSize,
        pythonScript,
      });

      // Démarrer le processus Python
      const pythonProcess = spawn('python', [pythonScript, filePath, modelSize]);

      let outputData = '';
      let errorData = '';

      // Gérer la sortie standard
      pythonProcess.stdout.on('data', (data) => {
        const output = data.toString();
        outputData += output;

        // Envoyer progression basée sur les logs Python
        const lines = output.split('\n');
        lines.forEach((line) => {
          if (line.includes('Loading model')) {
            event.sender.send('transcription-progress', {
              progress: 20,
              step: 'loading',
            });
          }

          if (line.includes('Starting transcription')) {
            event.sender.send('transcription-progress', {
              progress: 40,
              step: 'processing',
            });
          }
        });
      });

      // Gérer les erreurs
      pythonProcess.stderr.on('data', (data) => {
        errorData += data.toString();

        // Les warnings Whisper ne sont pas des erreurs bloquantes
        if (data.toString().includes('FP16 is not supported')) {
          event.sender.send('transcription-progress', {
            progress: 30,
            step: 'loading',
          });
        }
      });

      // Fin du processus
      pythonProcess.on('close', (code) => {
        console.log('Processus Python terminé avec code:', code);

        if (code === 0) {
          try {
            // Finalisation
            event.sender.send('transcription-progress', {
              progress: 100,
              step: 'finalizing',
            });

            // Parser le résultat JSON (dernière ligne de sortie)
            const lines = outputData.trim().split('\n');
            const lastLine = lines[lines.length - 1];
            let result;
            try {
              // Chercher la **dernière ligne qui est un JSON valide**
              const lines = outputData.trim().split('\n').reverse();
              for (const line of lines) {
                try {
                  result = JSON.parse(line);
                  break; // trouvé
                } catch {}
              }

              if (!result) throw new Error('Impossible de parser le JSON de sortie Python');
            } catch (parseError) {
              console.error('Erreur parsing résultat:', parseError, 'Output:', outputData);
              resolve({
                success: false,
                error: `Erreur parsing: ${parseError.message}`,
              });
              return;
            }
            resolve({
              success: true,
              text: result.text,
              language: result.language || 'fr',
              processingTime: result.processingTime || null,
            });
          } catch (parseError) {
            console.error('Erreur parsing résultat:', parseError);
            resolve({
              success: false,
              error: `Erreur parsing: ${parseError.message}`,
            });
          }
        } else {
          resolve({
            success: false,
            error: errorData || `Processus Python échoué avec code ${code}`,
          });
        }
      });

      // Gestion d'erreur du processus
      pythonProcess.on('error', (error) => {
        console.error('Erreur processus Python:', error);
        resolve({
          success: false,
          error: `Impossible de lancer Python: ${error.message}. Vérifiez que Python et Whisper sont installés.`,
        });
      });
    } catch (error) {
      console.error('Erreur transcription:', error);
      resolve({
        success: false,
        error: error.message,
      });
    }
  });
});

// Vérifier dépendances Python/Whisper
ipcMain.handle('check-dependencies', async () => {
  return new Promise((resolve) => {
    const pythonProcess = spawn('python', ['--version']);

    pythonProcess.on('close', (code) => {
      if (code === 0) {
        // Vérifier whisper
        const whisperCheck = spawn('python', ['-c', 'import whisper; print("OK")']);

        whisperCheck.on('close', (whisperCode) => {
          resolve({
            pythonInstalled: true,
            whisperInstalled: whisperCode === 0,
          });
        });
      } else {
        resolve({
          pythonInstalled: false,
          whisperInstalled: false,
        });
      }
    });
  });
});

// === LIFECYCLE DE L'APP ===

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
