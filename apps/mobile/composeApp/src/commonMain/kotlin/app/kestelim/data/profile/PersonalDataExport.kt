package app.kestelim.data.profile

import kotlinx.datetime.LocalDate
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement

/** KVKK "Verilerimi indir" (CLAUDE.md §10.1): the server's JSON, made readable, saved where the user chooses. */
object PersonalDataExport {
    const val MIME_TYPE = "application/json"

    private val pretty = Json { prettyPrint = true }

    /** Indented so it can be read in any text viewer; the content is not changed. */
    fun prettyJson(raw: String): String = pretty.encodeToString(JsonElement.serializer(), Json.parseToJsonElement(raw))

    fun fileName(today: LocalDate): String = "kestelim-verilerim-$today.json"
}
