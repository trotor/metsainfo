/**
 * Jakaminen sovelluksessa: iOS:n jakonäkymä (Share-plugin). WKWebView ei
 * tue <a download> -latausta, joten CSV kirjoitetaan välimuistihakemistoon
 * ja jaetaan tiedostona.
 */

import { isNative } from './index.js';
import { Share } from '@capacitor/share';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

function ignoreCancel(error) {
    // Käyttäjä sulki jakonäkymän: ei virhe
    if (/cancel/i.test(String(error?.message || error))) return;
    throw error;
}

export async function shareLink({ title, url }) {
    try {
        await Share.share({ title, url, dialogTitle: title });
    } catch (error) {
        ignoreCancel(error);
    }
}

/** Verkossa (esim. esimerkkimetsän raportti) tiedosto ladataan: jakonäkymää ei ole. */
function downloadTextFile(fileName, content) {
    const url = URL.createObjectURL(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareTextFile(fileName, content) {
    if (!isNative()) return downloadTextFile(fileName, content);
    const { uri } = await Filesystem.writeFile({
        path: fileName,
        data: content,
        directory: Directory.Cache,
        encoding: Encoding.UTF8
    });
    try {
        await Share.share({ title: fileName, files: [uri] });
    } catch (error) {
        ignoreCancel(error);
    }
}
