package app.kestelim.feature.lostfound

import app.kestelim.resources.Res
import app.kestelim.resources.lf_cat_bag
import app.kestelim.resources.lf_cat_clothing
import app.kestelim.resources.lf_cat_document
import app.kestelim.resources.lf_cat_jewelry
import app.kestelim.resources.lf_cat_keys
import app.kestelim.resources.lf_cat_other
import app.kestelim.resources.lf_cat_pet
import app.kestelim.resources.lf_cat_phone
import app.kestelim.resources.lf_cat_wallet
import app.kestelim.resources.lf_kind_found
import app.kestelim.resources.lf_kind_lost
import app.kestelim.resources.lf_status_closed
import app.kestelim.resources.lf_status_pending
import app.kestelim.resources.lf_status_published
import app.kestelim.resources.lf_status_rejected
import app.kestelim.ui.components.StatusTone
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.LocalDate
import kotlinx.datetime.minus
import org.jetbrains.compose.resources.StringResource

enum class LostFoundKind(val label: StringResource, val tone: StatusTone) {
    LOST(Res.string.lf_kind_lost, StatusTone.WARNING),
    FOUND(Res.string.lf_kind_found, StatusTone.SUCCESS),
    ;

    companion object {
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: LOST
    }
}

enum class LostFoundCategory(val label: StringResource) {
    PET(Res.string.lf_cat_pet),
    DOCUMENT(Res.string.lf_cat_document),
    KEYS(Res.string.lf_cat_keys),
    PHONE(Res.string.lf_cat_phone),
    WALLET(Res.string.lf_cat_wallet),
    BAG(Res.string.lf_cat_bag),
    JEWELRY(Res.string.lf_cat_jewelry),
    CLOTHING(Res.string.lf_cat_clothing),
    OTHER(Res.string.lf_cat_other),
    ;

    companion object {
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: OTHER
    }
}

/** Status of my own posts (K-088): text and icon, never colour alone. */
enum class LostFoundStatus(val label: StringResource, val tone: StatusTone) {
    PENDING_REVIEW(Res.string.lf_status_pending, StatusTone.INFO),
    PUBLISHED(Res.string.lf_status_published, StatusTone.SUCCESS),
    REJECTED(Res.string.lf_status_rejected, StatusTone.ERROR),
    CLOSED(Res.string.lf_status_closed, StatusTone.NEUTRAL),
    ;

    companion object {
        fun from(value: String) = entries.firstOrNull { it.name == value } ?: CLOSED
    }
}

/** Same limits as the API's CreateLostFoundDto and lost-found-rules (K-088). */
object LostFoundRules {
    const val TITLE_MIN = 3
    const val TITLE_MAX = 80
    const val DESCRIPTION_MIN = 10
    const val DESCRIPTION_MAX = 1000
    const val PLACE_MAX = 120
    const val MAX_PHOTOS = 3
    const val MAX_EVENT_AGE_DAYS = 60

    /** Today first, then back to [MAX_EVENT_AGE_DAYS] days ago: the only days the API accepts. */
    fun eventDays(today: LocalDate): List<LocalDate> = (0..MAX_EVENT_AGE_DAYS).map { today.minus(DatePeriod(days = it)) }
}
