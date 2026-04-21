<script setup lang="ts">
import Explanation from "./components/Explanation.vue";
import Visualization from "./components/Visualization.vue";
import Controls from "./components/Controls.vue";
</script>

<template>
  <v-app>
    <v-layout>
      <v-main>
        <v-container class="controls-and-canvas">
          <v-row>
            <v-col cols="12" md="4">
              <v-container>
                  <v-row>
                    <Explanation />
                  </v-row>
                  <v-row>
                    <Controls class="mt-10" />
                  </v-row>
              </v-container>
            </v-col>
            <v-col cols="12" md="8">
              <Visualization />
            </v-col>
          </v-row>
        </v-container>
      </v-main>
    </v-layout>
  </v-app>
</template>