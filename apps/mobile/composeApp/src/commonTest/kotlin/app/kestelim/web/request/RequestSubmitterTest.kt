package app.kestelim.web.request

import app.kestelim.web.ui.ExternalSites
import app.kestelim.web.ui.InAppBrowser
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class RequestSubmitterTest {
    @Test
    fun defaultSubmitterOnlyOpensTheSitesOwnPage() {
        val opened = mutableListOf<String>()
        val submitter = InAppBrowserSubmitter(InAppBrowser { opened += it; true })
        assertFalse(submitter.sendsDirectly)
        assertTrue(submitter.start())
        assertEquals(listOf("https://www.kestel.bel.tr/istekveoneri"), opened)
        assertEquals(ExternalSites.REQUEST_AND_SUGGESTION, opened.single())
    }

    @Test
    fun directSubmitterIsInertUntilTheMunicipalityPermits() {
        // TODO(İZİN): replaced by a real adapter only after written permission and an official endpoint.
        assertTrue(DirectSubmitter.sendsDirectly)
        assertFalse(DirectSubmitter.start())
    }

    @Test
    fun formFieldsFollowTheSitesOrderAndRequirements() {
        assertEquals(
            listOf(
                RequestField.NATIONAL_ID, RequestField.BIRTH_DATE, RequestField.FIRST_NAME, RequestField.LAST_NAME,
                RequestField.MOBILE, RequestField.EMAIL, RequestField.TEXT, RequestField.HIDE_PERSONAL_INFO,
                RequestField.IMAGE_CHECK,
            ),
            RequestField.entries,
        )
        assertEquals(
            setOf(RequestField.EMAIL, RequestField.TEXT, RequestField.HIDE_PERSONAL_INFO),
            RequestField.entries.filter { !it.required }.toSet(),
        )
    }
}
