# kotlinx.serialization — keep generated serializers for @Serializable DTOs
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers @kotlinx.serialization.Serializable class app.kestelim.** {
    *** Companion;
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class app.kestelim.**$$serializer { *; }

# Retrofit service interfaces are accessed reflectively
-keep,allowobfuscation interface app.kestelim.data.network.** { *; }
