package app.kestelim.web.request

import app.kestelim.resources.Res
import app.kestelim.resources.web_field_birth_date
import app.kestelim.resources.web_field_email
import app.kestelim.resources.web_field_first_name
import app.kestelim.resources.web_field_hide_info
import app.kestelim.resources.web_field_image_check
import app.kestelim.resources.web_field_last_name
import app.kestelim.resources.web_field_mobile
import app.kestelim.resources.web_field_national_id
import app.kestelim.resources.web_field_text
import app.kestelim.web.ui.ExternalSites
import app.kestelim.web.ui.InAppBrowser
import org.jetbrains.compose.resources.StringResource

/**
 * How an "İstek ve Öneri" request reaches the municipality (K-182). The form on the official site belongs to the
 * municipality's own system (ulakBEL) and is protected by an image check, and it asks for TC kimlik no and birth
 * date, which KESTELİM does not collect (CLAUDE.md §10.1). So the default never carries any data:
 * [InAppBrowserSubmitter] only opens the site's own page.
 *
 * A direct submission needs the municipality's written permission and an official endpoint; until then the only
 * implementation is the disabled [DirectSubmitter]. Neither development nor tests ever send to the live site.
 */
interface RequestSubmitter {
    /** True when this submitter sends the form itself instead of opening the site's page. */
    val sendsDirectly: Boolean

    /** Starts the request. For the default submitter this just opens the page; nothing the user typed is passed. */
    fun start(): Boolean
}

/** Default: open the site's own page; the user fills the form there. */
class InAppBrowserSubmitter(private val browser: InAppBrowser) : RequestSubmitter {
    override val sendsDirectly: Boolean = false
    override fun start(): Boolean = browser.open(ExternalSites.REQUEST_AND_SUGGESTION)
}

/**
 * TODO(İZİN): becomes real only after the municipality gives written permission and an official endpoint. It is
 * deliberately inert: it never contacts any server.
 */
object DirectSubmitter : RequestSubmitter {
    override val sendsDirectly: Boolean = true
    override fun start(): Boolean = false
}

/**
 * The fields of the site's form, in the site's order and wording (docs/KESTEL-WEB-ANALIZ.md §3). Used to show the
 * user what the form will ask, before opening it; the app itself has no inputs for them.
 */
enum class RequestField(val label: StringResource, val required: Boolean) {
    NATIONAL_ID(Res.string.web_field_national_id, true),
    BIRTH_DATE(Res.string.web_field_birth_date, true),
    FIRST_NAME(Res.string.web_field_first_name, true),
    LAST_NAME(Res.string.web_field_last_name, true),
    MOBILE(Res.string.web_field_mobile, true),
    EMAIL(Res.string.web_field_email, false),
    TEXT(Res.string.web_field_text, false),
    HIDE_PERSONAL_INFO(Res.string.web_field_hide_info, false),
    IMAGE_CHECK(Res.string.web_field_image_check, true),
}
