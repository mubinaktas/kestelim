@file:OptIn(ExperimentalWasmJsInterop::class)

package app.kestelim.web.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import kotlin.coroutines.resume
import kotlin.io.encoding.Base64
import kotlinx.coroutines.suspendCancellableCoroutine

@Composable
internal actual fun rememberReportFiles(): ReportFiles = remember { BrowserReportFiles }

/** The browser's own file chooser; on a phone it opens the camera. The files stay in the page's memory. */
private object BrowserReportFiles : ReportFiles {
    override val canAttach = true
    override val attachesToMail = false

    override suspend fun pick(max: Int) = choose("image/*,video/*", camera = false, many = max > 1)
    override suspend fun photo() = choose("image/*", camera = true, many = false)
    override suspend fun video() = choose("video/*", camera = true, many = false)

    private suspend fun choose(accept: String, camera: Boolean, many: Boolean): PickedFiles {
        val answer = suspendCancellableCoroutine { cont -> chooseFiles(accept, camera, many) { if (cont.isActive) cont.resume(it) } }
        // One "id|video or image|bytes" for each file.
        val files = answer.split(';').filter { it.isNotEmpty() }.map { it.split('|') }.map { (id, kind, bytes) -> ReportFile(id, kind == "video", bytes.toLong()) }
        return if (files.isEmpty()) PickedFiles.None else PickedFiles.Some(files)
    }

    override fun delete(files: List<ReportFile>) = files.forEach { forgetFile(it.path) }

    override suspend fun read(file: ReportFile): ByteArray? =
        suspendCancellableCoroutine { cont -> readFile(file.path) { if (cont.isActive) cont.resume(it) } }.takeIf { it.isNotEmpty() }?.let { Base64.decode(it) }

    override suspend fun mail(to: String, subject: String, body: String, files: List<ReportFile>): SendResult {
        // Phones' browsers can hand the files to the mail app through the share sheet; elsewhere only the text goes.
        val shared = files.isNotEmpty() && suspendCancellableCoroutine { cont ->
            shareFiles(files.joinToString(";") { it.path }, subject, "$to\n\n$body") { if (cont.isActive) cont.resume(it) }
        }
        if (shared) return SendResult.SHARE_OPEN
        // Links to a mail app end in an empty page wherever the page runs inside another one.
        return SendResult.WRITTEN
    }
}

private fun chooseFiles(accept: String, camera: Boolean, many: Boolean, done: (String) -> Unit): Unit = js(
    """{
    const kept = (window.kestelimFiles ||= new Map());
    const input = document.createElement('input');
    input.type = 'file'; input.accept = accept; input.multiple = many; input.style.display = 'none';
    if (camera) input.setAttribute('capture', 'environment');
    const end = (text) => { input.remove(); done(text); };
    // Photos are drawn anew, which makes them smaller and drops the place they were taken at.
    const clean = async (f) => {
        if (!f.type.startsWith('image/')) return f.type.startsWith('video/') ? f : null;
        try {
            const pic = await createImageBitmap(f);
            const k = Math.min(1, 2000 / Math.max(pic.width, pic.height));
            const c = document.createElement('canvas');
            c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k);
            c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height);
            const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
            return blob && new File([blob], 'fotograf.jpg', { type: 'image/jpeg' });
        } catch (e) { return null; }
    };
    input.addEventListener('change', async () => end((await Promise.all([...input.files].map(clean))).filter(Boolean).map((f) => {
        const id = 'f' + (window.kestelimFileCount = (window.kestelimFileCount || 0) + 1);
        kept.set(id, f);
        return id + '|' + (f.type.startsWith('video/') ? 'video' : 'image') + '|' + f.size;
    }).join(';')));
    input.addEventListener('cancel', () => end(''));
    document.body.appendChild(input);
    input.click();
    }""",
)

/** As base64: one string crosses from the page to the app much faster than millions of single bytes. */
private fun readFile(id: String, done: (String) -> Unit): Unit = js(
    """{
    const file = window.kestelimFiles && window.kestelimFiles.get(id);
    if (!file) { done(''); return; }
    const reader = new FileReader();
    reader.onload = () => done(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.onerror = () => done('');
    reader.readAsDataURL(file);
    }""",
)

private fun forgetFile(id: String): Unit = js("{ if (window.kestelimFiles) window.kestelimFiles.delete(id); }")

private fun shareFiles(ids: String, title: String, text: String, done: (Boolean) -> Unit): Unit = js(
    """{
    const files = ids.split(';').map((id) => window.kestelimFiles && window.kestelimFiles.get(id)).filter(Boolean);
    const data = { files, title, text };
    if (!navigator.canShare || !navigator.canShare(data)) done(false);
    else navigator.share(data).then(() => done(true), (e) => done(e.name === 'AbortError'));
    }""",
)
