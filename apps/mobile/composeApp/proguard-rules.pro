# kotlinx.serialization — keep generated serializers for @Serializable DTOs
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers @kotlinx.serialization.Serializable class app.kestelim.** {
    *** Companion;
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class app.kestelim.**$$serializer { *; }

# Ktor references SLF4J optionally; we do not ship a logger binding.
-dontwarn org.slf4j.**
